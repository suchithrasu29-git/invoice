<?php
// ============================================================
// backend/api/dashboard.php
// Real-time business statistics for dashboard
// ============================================================

require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../config/database.php';

$userId = require_auth();
$db     = Database::getConnection();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_response(false, null, 'Method not allowed.', 405);
}

// Auto-update overdue statuses
$db->prepare("
    UPDATE invoices SET status='overdue'
    WHERE user_id=? AND status='sent' AND due_date < CURDATE() AND amount_paid < total
")->execute([$userId]);

// ── Revenue Stats ─────────────────────────────────────────
$stmt = $db->prepare("
    SELECT
        COALESCE(SUM(total), 0) AS total_invoiced,
        COALESCE(SUM(amount_paid), 0) AS total_collected,
        COALESCE(SUM(CASE WHEN status='paid' THEN total ELSE 0 END), 0) AS paid_revenue,
        COALESCE(SUM(CASE WHEN status IN ('sent','overdue') THEN (total - amount_paid) ELSE 0 END), 0) AS outstanding,
        COALESCE(SUM(CASE WHEN status='overdue' THEN (total - amount_paid) ELSE 0 END), 0) AS overdue_amount,
        COUNT(*) AS total_invoices,
        SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) AS draft_count,
        SUM(CASE WHEN status='sent' THEN 1 ELSE 0 END) AS sent_count,
        SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) AS paid_count,
        SUM(CASE WHEN status='overdue' THEN 1 ELSE 0 END) AS overdue_count,
        SUM(CASE WHEN status='cancelled' THEN 1 ELSE 0 END) AS cancelled_count
    FROM invoices WHERE user_id=?
");
$stmt->execute([$userId]);
$stats = $stmt->fetch();

// ── Client Count ──────────────────────────────────────────
$stmt = $db->prepare("SELECT COUNT(*) as total FROM clients WHERE user_id=?");
$stmt->execute([$userId]);
$stats['total_clients'] = (int)$stmt->fetch()['total'];

// ── Monthly Revenue (last 6 months) ───────────────────────
$stmt = $db->prepare("
    SELECT DATE_FORMAT(issue_date, '%Y-%m') AS month,
           DATE_FORMAT(issue_date, '%b %Y') AS label,
           COALESCE(SUM(CASE WHEN status='paid' THEN total ELSE 0 END), 0) AS revenue,
           COALESCE(SUM(total), 0) AS invoiced
    FROM invoices
    WHERE user_id=? AND issue_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
    GROUP BY month, label
    ORDER BY month ASC
");
$stmt->execute([$userId]);
$stats['monthly_revenue'] = $stmt->fetchAll();

// ── Recent Invoices (last 5) ───────────────────────────────
$stmt = $db->prepare("
    SELECT i.id, i.invoice_number, i.status, i.total, i.due_date, i.issue_date,
           c.name AS client_name
    FROM invoices i JOIN clients c ON i.client_id = c.id
    WHERE i.user_id=?
    ORDER BY i.created_at DESC LIMIT 5
");
$stmt->execute([$userId]);
$stats['recent_invoices'] = $stmt->fetchAll();

// ── Top Clients by Revenue ────────────────────────────────
$stmt = $db->prepare("
    SELECT c.name, c.company,
           COUNT(i.id) AS invoice_count,
           COALESCE(SUM(i.amount_paid), 0) AS total_paid
    FROM clients c
    LEFT JOIN invoices i ON c.id = i.client_id AND i.user_id=?
    WHERE c.user_id=?
    GROUP BY c.id, c.name, c.company
    ORDER BY total_paid DESC
    LIMIT 5
");
$stmt->execute([$userId, $userId]);
$stats['top_clients'] = $stmt->fetchAll();

send_response(true, $stats);
