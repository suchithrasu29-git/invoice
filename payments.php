<?php
// ============================================================
// backend/api/payments.php
// Record & list payments against invoices
// ============================================================

require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../config/database.php';

$userId = require_auth();
$db     = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;
$invoiceId = isset($_GET['invoice_id']) ? (int)$_GET['invoice_id'] : null;

switch ($method) {

    case 'GET':
        if (!$invoiceId) send_response(false, null, 'invoice_id is required.', 400);
        // Verify invoice ownership
        $stmt = $db->prepare("SELECT id FROM invoices WHERE id=? AND user_id=?");
        $stmt->execute([$invoiceId, $userId]);
        if (!$stmt->fetch()) send_response(false, null, 'Invoice not found.', 404);

        $stmt = $db->prepare("SELECT * FROM payments WHERE invoice_id=? ORDER BY payment_date DESC");
        $stmt->execute([$invoiceId]);
        send_response(true, $stmt->fetchAll());
        break;

    case 'POST':
        $body = get_body();
        if (empty($body['invoice_id'])) send_response(false, null, 'invoice_id is required.', 422);
        if (empty($body['amount']) || (float)$body['amount'] <= 0) send_response(false, null, 'Valid amount required.', 422);
        if (empty($body['payment_date'])) send_response(false, null, 'payment_date is required.', 422);

        $invId = (int)$body['invoice_id'];

        // Verify ownership & get invoice total
        $stmt = $db->prepare("SELECT id, total, amount_paid, status FROM invoices WHERE id=? AND user_id=?");
        $stmt->execute([$invId, $userId]);
        $invoice = $stmt->fetch();
        if (!$invoice) send_response(false, null, 'Invoice not found.', 404);
        if ($invoice['status'] === 'cancelled') send_response(false, null, 'Cannot add payment to cancelled invoice.', 409);

        $remaining = (float)$invoice['total'] - (float)$invoice['amount_paid'];
        $amount    = min((float)$body['amount'], $remaining); // cap at remaining balance

        $stmt = $db->prepare("
            INSERT INTO payments (invoice_id, user_id, amount, payment_date, method, reference, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $invId, $userId,
            $amount,
            $body['payment_date'],
            $body['method'] ?? 'bank_transfer',
            trim($body['reference'] ?? ''),
            trim($body['notes'] ?? ''),
        ]);

        // Trigger will update invoice status automatically
        // But let's also manually recalculate for immediate response
        $stmt = $db->prepare("SELECT COALESCE(SUM(amount),0) as total_paid FROM payments WHERE invoice_id=?");
        $stmt->execute([$invId]);
        $row = $stmt->fetch();
        $totalPaid = (float)$row['total_paid'];
        $newStatus = $totalPaid >= (float)$invoice['total'] ? 'paid' : 'sent';

        $stmt = $db->prepare("UPDATE invoices SET amount_paid=?, status=? WHERE id=?");
        $stmt->execute([$totalPaid, $newStatus, $invId]);

        send_response(true, ['amount' => $amount, 'new_status' => $newStatus], 'Payment recorded.', 201);
        break;

    case 'DELETE':
        if (!$id) send_response(false, null, 'Payment ID required.', 400);
        $stmt = $db->prepare("DELETE FROM payments WHERE id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        if ($stmt->rowCount() === 0) send_response(false, null, 'Payment not found.', 404);
        send_response(true, null, 'Payment deleted.');
        break;

    default:
        send_response(false, null, 'Method not allowed.', 405);
}
