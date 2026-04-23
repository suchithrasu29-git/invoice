<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);
header('Content-Type: application/json');

require_once 'config/database.php';

try {
    $db = Database::getConnection();
    $status = "Success";
    $php_version = PHP_VERSION;
    $pdo_drivers = PDO::getAvailableDrivers();
    
    echo json_encode([
        'success' => true,
        'message' => 'Database connection successful',
        'php_version' => $php_version,
        'pdo_drivers' => $pdo_drivers,
        'db_config' => [
            'host' => DB_HOST,
            'name' => DB_NAME,
            'user' => DB_USER
        ]
    ]);
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => $e->getMessage()
    ]);
}
