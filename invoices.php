<?php
// ============================================================
// backend/api/invoices.php
// Full CRUD for invoice management with line items
// ============================================================

require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../config/database.php';

$userId = require_auth();
$db     = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {

    // ── LIST / GET INVOICES ────────────────────────────────────
    case 'GET':
        if ($id) {
            $stmt = $db->prepare("
                SELECT i.*, c.name as client_name, c.email as client_email,
                       c.company as client_company, c.address as client_address,
                       c.phone as client_phone
                FROM invoices i
                JOIN clients c ON i.client_id = c.id
                WHERE i.id=? AND i.user_id=?
            ");
            $stmt->execute([$id, $userId]);
            $invoice = $stmt->fetch();
            if (!$invoice) send_response(false, null, 'Invoice not found.', 404);

            // Get line items
            $stmt = $db->prepare("SELECT * FROM invoice_items WHERE invoice_id=? ORDER BY sort_order");
            $stmt->execute([$id]);
            $invoice['items'] = $stmt->fetchAll();

            // Get payments
            $stmt = $db->prepare("SELECT * FROM payments WHERE invoice_id=? ORDER BY payment_date DESC");
            $stmt->execute([$id]);
            $invoice['payments'] = $stmt->fetchAll();

            send_response(true, $invoice);
        } else {
            $status   = $_GET['status'] ?? '';
            $clientId = isset($_GET['client_id']) ? (int)$_GET['client_id'] : null;
            $search   = $_GET['search'] ?? '';

            $sql    = "SELECT i.*, c.name as client_name, c.company as client_company
                       FROM invoices i JOIN clients c ON i.client_id = c.id
                       WHERE i.user_id=?";
            $params = [$userId];

            if ($status) { $sql .= " AND i.status=?"; $params[] = $status; }
            if ($clientId) { $sql .= " AND i.client_id=?"; $params[] = $clientId; }
            if ($search) {
                $sql .= " AND (i.invoice_number LIKE ? OR c.name LIKE ?)";
                $like = "%$search%";
                $params[] = $like; $params[] = $like;
            }

            $sql .= " ORDER BY i.created_at DESC";
            $stmt = $db->prepare($sql);
            $stmt->execute($params);
            send_response(true, $stmt->fetchAll());
        }
        break;

    // ── CREATE INVOICE ─────────────────────────────────────────
    case 'POST':
        $body = get_body();
        validate_invoice_body($body);

        // Verify client belongs to user
        $stmt = $db->prepare("SELECT id FROM clients WHERE id=? AND user_id=?");
        $stmt->execute([$body['client_id'], $userId]);
        if (!$stmt->fetch()) send_response(false, null, 'Invalid client.', 422);

        // Auto-generate invoice number if not provided
        if (empty($body['invoice_number'])) {
            $stmt = $db->prepare("SELECT COUNT(*)+1 as next_num FROM invoices WHERE user_id=?");
            $stmt->execute([$userId]);
            $row = $stmt->fetch();
            $body['invoice_number'] = 'INV-' . str_pad($row['next_num'], 4, '0', STR_PAD_LEFT);
        }

        // Check duplicate invoice number
        $stmt = $db->prepare("SELECT id FROM invoices WHERE invoice_number=? AND user_id=?");
        $stmt->execute([$body['invoice_number'], $userId]);
        if ($stmt->fetch()) send_response(false, null, 'Invoice number already exists.', 409);

        $totals = calculate_totals($body['items'], (float)($body['tax_rate'] ?? 0), (float)($body['discount_amount'] ?? 0));

        $db->beginTransaction();
        try {
            $stmt = $db->prepare("
                INSERT INTO invoices (user_id, client_id, invoice_number, issue_date, due_date,
                    status, subtotal, tax_rate, tax_amount, discount_amount, total, notes, terms)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $userId,
                (int)$body['client_id'],
                trim($body['invoice_number']),
                $body['issue_date'],
                $body['due_date'],
                $body['status'] ?? 'draft',
                $totals['subtotal'],
                $totals['tax_rate'],
                $totals['tax_amount'],
                $totals['discount'],
                $totals['total'],
                trim($body['notes'] ?? ''),
                trim($body['terms'] ?? ''),
            ]);

            $invoiceId = (int)$db->lastInsertId();
            insert_items($db, $invoiceId, $body['items']);
            $db->commit();
        } catch (Exception $e) {
            $db->rollBack();
            send_response(false, null, 'Failed to create invoice: ' . $e->getMessage(), 500);
        }

        $invoice = get_full_invoice($db, $invoiceId, $userId);
        send_response(true, $invoice, 'Invoice created.', 201);
        break;

    // ── UPDATE INVOICE ─────────────────────────────────────────
    case 'PUT':
        if (!$id) send_response(false, null, 'Invoice ID required.', 400);
        $body = get_body();

        $stmt = $db->prepare("SELECT id, status FROM invoices WHERE id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        $existing = $stmt->fetch();
        if (!$existing) send_response(false, null, 'Invoice not found.', 404);

        $totals = calculate_totals($body['items'] ?? [], (float)($body['tax_rate'] ?? 0), (float)($body['discount_amount'] ?? 0));

        $db->beginTransaction();
        try {
            $stmt = $db->prepare("
                UPDATE invoices SET client_id=?, issue_date=?, due_date=?, status=?,
                    subtotal=?, tax_rate=?, tax_amount=?, discount_amount=?, total=?,
                    notes=?, terms=?, updated_at=NOW()
                WHERE id=? AND user_id=?
            ");
            $stmt->execute([
                (int)($body['client_id'] ?? 0),
                $body['issue_date'] ?? date('Y-m-d'),
                $body['due_date'] ?? date('Y-m-d'),
                $body['status'] ?? $existing['status'],
                $totals['subtotal'],
                $totals['tax_rate'],
                $totals['tax_amount'],
                $totals['discount'],
                $totals['total'],
                trim($body['notes'] ?? ''),
                trim($body['terms'] ?? ''),
                $id, $userId,
            ]);

            // Replace line items
            $stmt = $db->prepare("DELETE FROM invoice_items WHERE invoice_id=?");
            $stmt->execute([$id]);
            if (!empty($body['items'])) {
                insert_items($db, $id, $body['items']);
            }
            $db->commit();
        } catch (Exception $e) {
            $db->rollBack();
            send_response(false, null, 'Failed to update invoice.', 500);
        }

        send_response(true, get_full_invoice($db, $id, $userId), 'Invoice updated.');
        break;

    // ── DELETE INVOICE ─────────────────────────────────────────
    case 'DELETE':
        if (!$id) send_response(false, null, 'Invoice ID required.', 400);
        $stmt = $db->prepare("DELETE FROM invoices WHERE id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        if ($stmt->rowCount() === 0) send_response(false, null, 'Invoice not found.', 404);
        send_response(true, null, 'Invoice deleted.');
        break;

    default:
        send_response(false, null, 'Method not allowed.', 405);
}

// ── Helpers ──────────────────────────────────────────────────
function validate_invoice_body(array $body): void {
    if (empty($body['client_id'])) send_response(false, null, 'Client is required.', 422);
    if (empty($body['issue_date'])) send_response(false, null, 'Issue date is required.', 422);
    if (empty($body['due_date']))   send_response(false, null, 'Due date is required.', 422);
    if (empty($body['items']) || !is_array($body['items'])) {
        send_response(false, null, 'At least one line item is required.', 422);
    }
}

function calculate_totals(array $items, float $taxRate, float $discount): array {
    $subtotal = 0;
    foreach ($items as $item) {
        $subtotal += (float)($item['quantity'] ?? 1) * (float)($item['unit_price'] ?? 0);
    }
    $taxAmount = ($subtotal - $discount) * ($taxRate / 100);
    return [
        'subtotal'   => round($subtotal, 2),
        'tax_rate'   => $taxRate,
        'tax_amount' => round($taxAmount, 2),
        'discount'   => round($discount, 2),
        'total'      => round($subtotal - $discount + $taxAmount, 2),
    ];
}

function insert_items(PDO $db, int $invoiceId, array $items): void {
    $stmt = $db->prepare("
        INSERT INTO invoice_items (invoice_id, description, quantity, unit_price, sort_order)
        VALUES (?, ?, ?, ?, ?)
    ");
    foreach ($items as $i => $item) {
        if (empty($item['description'])) continue;
        $stmt->execute([
            $invoiceId,
            trim($item['description']),
            max(0, (float)($item['quantity'] ?? 1)),
            max(0, (float)($item['unit_price'] ?? 0)),
            $i,
        ]);
    }
}

function get_full_invoice(PDO $db, int $id, int $userId): ?array {
    $stmt = $db->prepare("
        SELECT i.*, c.name as client_name, c.email as client_email,
               c.company as client_company, c.address as client_address, c.phone as client_phone
        FROM invoices i JOIN clients c ON i.client_id = c.id
        WHERE i.id=? AND i.user_id=?
    ");
    $stmt->execute([$id, $userId]);
    $invoice = $stmt->fetch();
    if (!$invoice) return null;

    $stmt = $db->prepare("SELECT * FROM invoice_items WHERE invoice_id=? ORDER BY sort_order");
    $stmt->execute([$id]);
    $invoice['items'] = $stmt->fetchAll();

    $stmt = $db->prepare("SELECT * FROM payments WHERE invoice_id=? ORDER BY payment_date DESC");
    $stmt->execute([$id]);
    $invoice['payments'] = $stmt->fetchAll();

    return $invoice;
}
