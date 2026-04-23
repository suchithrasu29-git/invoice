<?php
// ============================================================
// backend/middleware/cors.php
// CORS headers + session management
// ============================================================

error_reporting(E_ALL);
ini_set('display_errors', 1);

// Allow React dev server (port 3000) or production origin
$allowed_origins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://127.0.0.1:5173',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';

if (in_array($origin, $allowed_origins)) {
    header("Access-Control-Allow-Origin: $origin");
} else {
    header("Access-Control-Allow-Origin: http://localhost:3000");
}

header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Start session safely
if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
    // On some Windows setups, default session path fails. 
    // We'll use a local 'sessions' directory in the backend folder.
    $session_dir = __DIR__ . '/../sessions';
    if (!is_dir($session_dir)) {
        @mkdir($session_dir, 0777, true);
    }
    
    if (is_writable($session_dir)) {
        session_save_path($session_dir);
    }
    
    session_start();
}

// Helper: send JSON response
function send_response(bool $success, $data = null, string $message = '', int $code = 200): void {
    http_response_code($code);
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    echo json_encode($response);
    exit;
}

// Helper: require authenticated session
function require_auth(): int {
    if (empty($_SESSION['user_id'])) {
        send_response(false, null, 'Unauthorized. Please log in.', 401);
    }
    return (int) $_SESSION['user_id'];
}

// Helper: get request body as array
function get_body(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}
