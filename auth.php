<?php
// ============================================================
// backend/api/auth.php
// Routes: POST /register, POST /login, POST /logout, GET /me
// ============================================================

require_once __DIR__ . '/../middleware/cors.php';
require_once __DIR__ . '/../config/database.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

switch ("$method:$action") {

    // ── REGISTER ──────────────────────────────────────────────
    case 'POST:register':
        $body = get_body();
        $required = ['business_name', 'owner_name', 'email', 'password'];
        foreach ($required as $field) {
            if (empty($body[$field])) {
                send_response(false, null, "Field '$field' is required.", 422);
            }
        }

        $email = strtolower(trim($body['email']));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            send_response(false, null, 'Invalid email address.', 422);
        }
        if (strlen($body['password']) < 8) {
            send_response(false, null, 'Password must be at least 8 characters.', 422);
        }

        $db = Database::getConnection();

        // Check duplicate email
        $stmt = $db->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            send_response(false, null, 'Email already registered.', 409);
        }

        $hash = password_hash($body['password'], PASSWORD_BCRYPT, ['cost' => 12]);
        $stmt = $db->prepare("
            INSERT INTO users (business_name, owner_name, email, password_hash, phone, currency, tax_rate)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            trim($body['business_name']),
            trim($body['owner_name']),
            $email,
            $hash,
            trim($body['phone'] ?? ''),
            $body['currency'] ?? 'USD',
            (float)($body['tax_rate'] ?? 0),
        ]);

        $userId = (int)$db->lastInsertId();
        $_SESSION['user_id'] = $userId;

        $user = get_user_by_id($db, $userId);
        send_response(true, $user, 'Registration successful.', 201);
        break;

    // ── LOGIN ──────────────────────────────────────────────────
    case 'POST:login':
        $body = get_body();
        if (empty($body['email']) || empty($body['password'])) {
            send_response(false, null, 'Email and password are required.', 422);
        }

        $db = Database::getConnection();
        $stmt = $db->prepare("SELECT * FROM users WHERE email = ?");
        $stmt->execute([strtolower(trim($body['email']))]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($body['password'], $user['password_hash'])) {
            send_response(false, null, 'Invalid email or password.', 401);
        }

        $_SESSION['user_id'] = $user['id'];
        unset($user['password_hash']);
        send_response(true, $user, 'Login successful.');
        break;

    // ── LOGOUT ─────────────────────────────────────────────────
    case 'POST:logout':
        session_destroy();
        send_response(true, null, 'Logged out successfully.');
        break;

    // ── GET CURRENT USER ───────────────────────────────────────
    case 'GET:me':
        $userId = require_auth();
        $db = Database::getConnection();
        $user = get_user_by_id($db, $userId);
        if (!$user) send_response(false, null, 'User not found.', 404);
        send_response(true, $user);
        break;

    // ── UPDATE PROFILE ─────────────────────────────────────────
    case 'PUT:profile':
        $userId = require_auth();
        $body = get_body();
        $db = Database::getConnection();

        $stmt = $db->prepare("
            UPDATE users SET business_name=?, owner_name=?, phone=?, address=?,
                             currency=?, tax_rate=?, updated_at=NOW()
            WHERE id=?
        ");
        $stmt->execute([
            trim($body['business_name'] ?? ''),
            trim($body['owner_name'] ?? ''),
            trim($body['phone'] ?? ''),
            trim($body['address'] ?? ''),
            $body['currency'] ?? 'USD',
            (float)($body['tax_rate'] ?? 0),
            $userId,
        ]);

        $user = get_user_by_id($db, $userId);
        send_response(true, $user, 'Profile updated.');
        break;

    default:
        send_response(false, null, 'Invalid endpoint or method.', 404);
}

// ── Helper ──────────────────────────────────────────────────
function get_user_by_id(PDO $db, int $id): ?array {
    $stmt = $db->prepare("SELECT id, business_name, owner_name, email, phone, address, currency, tax_rate, created_at FROM users WHERE id=?");
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}
