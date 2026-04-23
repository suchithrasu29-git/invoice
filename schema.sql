-- ============================================================
-- Small Business Invoice & Billing Portal
-- Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS invoice_portal CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE invoice_portal;

-- ============================================================
-- TABLE 1: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    business_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    address TEXT,
    logo_url VARCHAR(255),
    currency VARCHAR(10) DEFAULT 'USD',
    tax_rate DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE 2: clients
-- ============================================================
CREATE TABLE IF NOT EXISTS clients (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(20),
    company VARCHAR(150),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id)
);

-- ============================================================
-- TABLE 3: invoices
-- ============================================================
CREATE TABLE IF NOT EXISTS invoices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    client_id INT NOT NULL,
    invoice_number VARCHAR(50) NOT NULL,
    issue_date DATE NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('draft','sent','paid','overdue','cancelled') DEFAULT 'draft',
    subtotal DECIMAL(12,2) DEFAULT 0.00,
    tax_rate DECIMAL(5,2) DEFAULT 0.00,
    tax_amount DECIMAL(12,2) DEFAULT 0.00,
    discount_amount DECIMAL(12,2) DEFAULT 0.00,
    total DECIMAL(12,2) DEFAULT 0.00,
    amount_paid DECIMAL(12,2) DEFAULT 0.00,
    notes TEXT,
    terms TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT,
    UNIQUE KEY unique_invoice_per_user (user_id, invoice_number),
    INDEX idx_user_id (user_id),
    INDEX idx_status (status),
    INDEX idx_due_date (due_date)
);

-- ============================================================
-- TABLE 4: invoice_items
-- ============================================================
CREATE TABLE IF NOT EXISTS invoice_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_id INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    unit_price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    line_total DECIMAL(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    sort_order INT DEFAULT 0,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    INDEX idx_invoice_id (invoice_id)
);

-- ============================================================
-- TABLE 5: payments
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    invoice_id INT NOT NULL,
    user_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_date DATE NOT NULL,
    method ENUM('cash','bank_transfer','credit_card','cheque','upi','other') DEFAULT 'bank_transfer',
    reference VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_invoice_id (invoice_id),
    INDEX idx_user_id (user_id)
);

-- ============================================================
-- STORED PROCEDURE: Update invoice payment status
-- ============================================================
DELIMITER //
CREATE PROCEDURE IF NOT EXISTS update_invoice_payment_status(IN p_invoice_id INT)
BEGIN
    DECLARE v_total DECIMAL(12,2);
    DECLARE v_paid DECIMAL(12,2);
    DECLARE v_due_date DATE;
    DECLARE v_new_status VARCHAR(20);

    SELECT total, due_date INTO v_total, v_due_date FROM invoices WHERE id = p_invoice_id;
    SELECT COALESCE(SUM(amount), 0) INTO v_paid FROM payments WHERE invoice_id = p_invoice_id;

    UPDATE invoices SET amount_paid = v_paid WHERE id = p_invoice_id;

    IF v_paid >= v_total THEN
        SET v_new_status = 'paid';
    ELSEIF v_due_date < CURDATE() AND v_paid < v_total THEN
        SET v_new_status = 'overdue';
    ELSE
        SET v_new_status = 'sent';
    END IF;

    UPDATE invoices SET status = v_new_status WHERE id = p_invoice_id AND status != 'draft' AND status != 'cancelled';
END //
DELIMITER ;

-- ============================================================
-- TRIGGER: Auto-update overdue status
-- ============================================================
DELIMITER //
CREATE TRIGGER IF NOT EXISTS after_payment_insert
AFTER INSERT ON payments
FOR EACH ROW
BEGIN
    CALL update_invoice_payment_status(NEW.invoice_id);
END //
DELIMITER ;

-- ============================================================
-- Sample seed data (optional - for testing)
-- ============================================================
-- Password for demo user is: Demo@1234 (bcrypt hashed)
INSERT INTO users (business_name, owner_name, email, password_hash, phone, address, currency, tax_rate)
VALUES (
    'Demo Business Co.',
    'John Demo',
    'demo@invoiceportal.com',
    '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    '+1-555-0100',
    '123 Main Street, Suite 100, New York, NY 10001',
    'USD',
    10.00
);
