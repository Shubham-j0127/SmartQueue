-- Create database
CREATE DATABASE IF NOT EXISTS smartqueue;
USE smartqueue;

-- Services table
CREATE TABLE IF NOT EXISTS services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Queue table
CREATE TABLE IF NOT EXISTS queue (
  id VARCHAR(50) PRIMARY KEY,
  token_number VARCHAR(10) UNIQUE NOT NULL,
  customer_id VARCHAR(50),
  customer_name VARCHAR(255) NOT NULL,
  service VARCHAR(255) NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('waiting', 'called', 'completed') DEFAULT 'waiting',
  is_emergency BOOLEAN DEFAULT FALSE,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

ALTER TABLE queue ADD COLUMN completed_at TIMESTAMP NULL;
