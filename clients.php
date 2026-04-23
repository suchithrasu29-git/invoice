<?php
// ============================================================
// backend/api/clients.php
// Full CRUD for client management
// ============================================================

require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../config/database.php';

$userId = require_auth();
$db     = Database::getConnection();
$method = $_SERVER['REQUEST_METHOD'];
$id     = isset($_GET['id']) ? (int)$_GET['id'] : null;

switch ($method) {

    // ── LIST ALL CLIENTS ───────────────────────────────────────
    case 'GET':
        if ($id) {
            // Single client
            $stmt = $db->prepare("SELECT * FROM clients WHERE id=? AND user_id=?");
            $stmt->execute([$id, $userId]);
            $client = $stmt->fetch();
            if (!$client) send_response(false, null, 'Client not found.', 404);
            send_response(true, $client);
        } else {
            $search = $_GET['search'] ?? '';
            if ($search) {
                $stmt = $db->prepare("
                    SELECT * FROM clients
                    WHERE user_id=? AND (name LIKE ? OR email LIKE ? OR company LIKE ?)
                    ORDER BY name ASC
                ");
                $like = "%$search%";
                $stmt->execute([$userId, $like, $like, $like]);
            } else {
                $stmt = $db->prepare("SELECT * FROM clients WHERE user_id=? ORDER BY name ASC");
                $stmt->execute([$userId]);
            }
            send_response(true, $stmt->fetchAll());
        }
        break;

    // ── CREATE CLIENT ──────────────────────────────────────────
    case 'POST':
        $body = get_body();
        if (empty($body['name'])) {
            send_response(false, null, 'Client name is required.', 422);
        }

        $stmt = $db->prepare("
            INSERT INTO clients (user_id, name, email, phone, company, address, city, country, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            trim($body['name']),
            trim($body['email'] ?? ''),
            trim($body['phone'] ?? ''),
            trim($body['company'] ?? ''),
            trim($body['address'] ?? ''),
            trim($body['city'] ?? ''),
            trim($body['country'] ?? ''),
            trim($body['notes'] ?? ''),
        ]);

        $newId = (int)$db->lastInsertId();
        $stmt  = $db->prepare("SELECT * FROM clients WHERE id=?");
        $stmt->execute([$newId]);
        send_response(true, $stmt->fetch(), 'Client created.', 201);
        break;

    // ── UPDATE CLIENT ──────────────────────────────────────────
    case 'PUT':
        if (!$id) send_response(false, null, 'Client ID required.', 400);
        $body = get_body();

        // Verify ownership
        $stmt = $db->prepare("SELECT id FROM clients WHERE id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        if (!$stmt->fetch()) send_response(false, null, 'Client not found.', 404);

        $stmt = $db->prepare("
            UPDATE clients SET name=?, email=?, phone=?, company=?, address=?, city=?, country=?, notes=?, updated_at=NOW()
            WHERE id=? AND user_id=?
        ");
        $stmt->execute([
            trim($body['name'] ?? ''),
            trim($body['email'] ?? ''),
            trim($body['phone'] ?? ''),
            trim($body['company'] ?? ''),
            trim($body['address'] ?? ''),
            trim($body['city'] ?? ''),
            trim($body['country'] ?? ''),
            trim($body['notes'] ?? ''),
            $id, $userId,
        ]);

        $stmt = $db->prepare("SELECT * FROM clients WHERE id=?");
        $stmt->execute([$id]);
        send_response(true, $stmt->fetch(), 'Client updated.');
        break;

    // ── DELETE CLIENT ──────────────────────────────────────────
    case 'DELETE':
        if (!$id) send_response(false, null, 'Client ID required.', 400);

        // Check for existing invoices
        $stmt = $db->prepare("SELECT COUNT(*) as cnt FROM invoices WHERE client_id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        if ($row['cnt'] > 0) {
            send_response(false, null, 'Cannot delete client with existing invoices.', 409);
        }

        $stmt = $db->prepare("DELETE FROM clients WHERE id=? AND user_id=?");
        $stmt->execute([$id, $userId]);
        if ($stmt->rowCount() === 0) send_response(false, null, 'Client not found.', 404);
        send_response(true, null, 'Client deleted.');
        break;

    default:
        send_response(false, null, 'Method not allowed.', 405);
}
