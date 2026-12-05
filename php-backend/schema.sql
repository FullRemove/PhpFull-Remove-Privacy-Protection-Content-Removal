-- Full Remove — MySQL 8.0 / MariaDB Schema for Hostinger phpMyAdmin
-- Import this file directly into your Hostinger MySQL database via phpMyAdmin.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE TABLE IF NOT EXISTS `users` (
  `email` VARCHAR(191) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `workspace_name` VARCHAR(200) DEFAULT NULL,
  `access_status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `role` ENUM('customer', 'owner', 'admin', 'analyst', 'viewer') NOT NULL DEFAULT 'customer',
  `id_document_name` VARCHAR(255) DEFAULT NULL,
  `id_document_uploaded_at` VARCHAR(40) DEFAULT NULL,
  `id_document_vault_id` VARCHAR(100) DEFAULT NULL,
  `id_document_mime` VARCHAR(120) DEFAULT NULL,
  `id_document_size_bytes` BIGINT DEFAULT NULL,
  `face_photo_name` VARCHAR(255) DEFAULT NULL,
  `face_photo_uploaded_at` VARCHAR(40) DEFAULT NULL,
  `face_photo_vault_id` VARCHAR(100) DEFAULT NULL,
  `face_photo_mime` VARCHAR(120) DEFAULT NULL,
  `face_photo_size_bytes` BIGINT DEFAULT NULL,
  `kyc_status` ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  `kyc_note` TEXT DEFAULT NULL,
  `kyc_reviewed_by` VARCHAR(191) DEFAULT NULL,
  `kyc_reviewed_at` VARCHAR(40) DEFAULT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sessions` (
  `token` VARCHAR(128) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `expires_at` BIGINT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`token`),
  KEY `idx_sessions_email` (`user_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auth_codes` (
  `email` VARCHAR(191) NOT NULL,
  `code` VARCHAR(16) NOT NULL,
  `expires_at` BIGINT NOT NULL,
  `failed_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `rate_limits` (
  `bucket_key` VARCHAR(191) NOT NULL,
  `timestamps_json` TEXT NOT NULL,
  `updated_at` BIGINT NOT NULL,
  PRIMARY KEY (`bucket_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inquiries` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `interest` VARCHAR(255) NOT NULL,
  `message` TEXT NOT NULL,
  `language` VARCHAR(16) NOT NULL DEFAULT 'en',
  `status` ENUM('new', 'reviewed', 'converted', 'archived') NOT NULL DEFAULT 'new',
  `converted_case_id` VARCHAR(64) DEFAULT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_inquiries_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cases` (
  `id` VARCHAR(64) NOT NULL,
  `case_number` VARCHAR(64) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `customer_name` VARCHAR(160) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `platform` VARCHAR(120) NOT NULL,
  `source_url` TEXT NOT NULL,
  `complaint_type` VARCHAR(32) NOT NULL DEFAULT 'privacy',
  `description` TEXT NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'submitted',
  `service_code` VARCHAR(64) DEFAULT NULL,
  `assigned_to` VARCHAR(191) DEFAULT NULL,
  `monitoring_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `last_monitored_at` VARCHAR(40) DEFAULT NULL,
  `authorization_accepted` TINYINT(1) NOT NULL DEFAULT 0,
  `authorization_accepted_at` VARCHAR(40) DEFAULT NULL,
  `authorization_signer_name` VARCHAR(160) DEFAULT NULL,
  `mirrors_json` LONGTEXT DEFAULT NULL,
  `submitted_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_case_number` (`case_number`),
  KEY `idx_cases_customer` (`customer_email`),
  KEY `idx_cases_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_evidence` (
  `id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(40) NOT NULL,
  `reference_url` TEXT DEFAULT NULL,
  `file_name` VARCHAR(255) DEFAULT NULL,
  `sha256_preview` VARCHAR(64) DEFAULT NULL,
  `has_encrypted_file` TINYINT(1) NOT NULL DEFAULT 0,
  `mime_type` VARCHAR(120) DEFAULT NULL,
  `file_size_bytes` BIGINT DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `uploaded_by_role` ENUM('customer', 'staff') NOT NULL,
  `uploaded_by_email` VARCHAR(191) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ev_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_activity` (
  `id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `activity_type` VARCHAR(64) NOT NULL,
  `message` TEXT NOT NULL,
  `visibility` ENUM('customer', 'staff') NOT NULL DEFAULT 'customer',
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_act_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_messages` (
  `id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `sender_role` ENUM('customer', 'staff') NOT NULL,
  `sender_email` VARCHAR(191) NOT NULL,
  `message` TEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_msg_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_submissions` (
  `id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `platform` VARCHAR(120) NOT NULL,
  `submission_channel` VARCHAR(40) NOT NULL,
  `status` VARCHAR(40) NOT NULL,
  `external_reference` VARCHAR(160) DEFAULT NULL,
  `response_summary` TEXT DEFAULT NULL,
  `submitted_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_sub_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `case_verifications` (
  `id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `result` VARCHAR(40) NOT NULL,
  `checked_url` TEXT NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `checked_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ver_case` (`case_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` VARCHAR(64) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `body` TEXT NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notif_email` (`user_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `invoices` (
  `id` VARCHAR(64) NOT NULL,
  `invoice_number` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NOT NULL,
  `case_number` VARCHAR(64) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `service_code` VARCHAR(64) NOT NULL,
  `service_name` VARCHAR(255) NOT NULL,
  `amount_usd` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('unpaid', 'pending_review', 'paid') NOT NULL DEFAULT 'unpaid',
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_invoice_number` (`invoice_number`),
  KEY `idx_inv_customer` (`customer_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payments` (
  `id` VARCHAR(64) NOT NULL,
  `invoice_id` VARCHAR(64) NOT NULL,
  `invoice_number` VARCHAR(64) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `method` VARCHAR(32) NOT NULL,
  `reference` VARCHAR(160) NOT NULL,
  `amount_usd` DECIMAL(10, 2) NOT NULL,
  `status` ENUM('pending_review', 'approved', 'rejected') NOT NULL DEFAULT 'pending_review',
  `payment_type` VARCHAR(24) NOT NULL DEFAULT 'full',
  `payment_link_id` VARCHAR(64) DEFAULT NULL,
  `whatsapp_status` ENUM('none', 'opened', 'sent_confirmed') NOT NULL DEFAULT 'none',
  `receipt_vault_id` VARCHAR(100) DEFAULT NULL,
  `receipt_file_name` VARCHAR(255) DEFAULT NULL,
  `receipt_mime_type` VARCHAR(120) DEFAULT NULL,
  `receipt_size_bytes` BIGINT DEFAULT NULL,
  `receipt_sha256_preview` VARCHAR(64) DEFAULT NULL,
  `admin_note` TEXT DEFAULT NULL,
  `reviewed_by` VARCHAR(191) DEFAULT NULL,
  `reviewed_at` VARCHAR(40) DEFAULT NULL,
  `submitted_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pay_customer` (`customer_email`),
  KEY `idx_pay_invoice` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `clinic_wallets` (
  `id` VARCHAR(32) NOT NULL,
  `zaincash_wallet` VARCHAR(64) NOT NULL DEFAULT '',
  `zaincash_label` VARCHAR(120) NOT NULL DEFAULT 'ZainCash Wallet',
  `qicard_wallet` VARCHAR(64) NOT NULL DEFAULT '',
  `qicard_label` VARCHAR(120) NOT NULL DEFAULT 'QiCard Wallet',
  `fib_wallet` VARCHAR(64) NOT NULL DEFAULT '',
  `fib_label` VARCHAR(120) NOT NULL DEFAULT 'FIB (First Iraqi Bank)',
  `default_currency` VARCHAR(12) NOT NULL DEFAULT 'USD',
  `instructions` TEXT DEFAULT NULL,
  `updated_by` VARCHAR(191) NOT NULL DEFAULT 'system',
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_controls` (
  `id` VARCHAR(32) NOT NULL,
  `zaincash_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `qicard_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `fib_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `gammal_tech_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `bank_transfer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `card_transfer_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `cash_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `case_submissions_paused` TINYINT(1) NOT NULL DEFAULT 0,
  `case_pause_message` VARCHAR(400) NOT NULL DEFAULT '',
  `updated_by` VARCHAR(191) NOT NULL DEFAULT 'system',
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `payment_links` (
  `id` VARCHAR(64) NOT NULL,
  `token` VARCHAR(96) NOT NULL,
  `invoice_id` VARCHAR(64) NOT NULL,
  `invoice_number` VARCHAR(64) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `customer_name` VARCHAR(160) NOT NULL DEFAULT '',
  `customer_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `provider` VARCHAR(32) NOT NULL,
  `wallet_address` VARCHAR(64) NOT NULL,
  `payment_type` VARCHAR(24) NOT NULL DEFAULT 'full',
  `installment_number` INT UNSIGNED DEFAULT NULL,
  `installment_total` INT UNSIGNED DEFAULT NULL,
  `amount_usd` DECIMAL(10, 2) NOT NULL,
  `currency` VARCHAR(12) NOT NULL DEFAULT 'USD',
  `status` VARCHAR(24) NOT NULL DEFAULT 'pending',
  `note` VARCHAR(255) DEFAULT NULL,
  `whatsapp_phone` VARCHAR(40) DEFAULT NULL,
  `whatsapp_sent_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_reminded_at` VARCHAR(40) DEFAULT NULL,
  `created_by` VARCHAR(191) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  `paid_at` VARCHAR(40) DEFAULT NULL,
  `payment_id` VARCHAR(64) DEFAULT NULL,
  `transaction_ref` VARCHAR(160) DEFAULT NULL,
  `expires_at` VARCHAR(40) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_paylink_token` (`token`),
  KEY `idx_paylink_customer` (`customer_email`),
  KEY `idx_paylink_invoice` (`invoice_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `support_tickets` (
  `id` VARCHAR(64) NOT NULL,
  `ticket_number` VARCHAR(64) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `category` VARCHAR(64) NOT NULL,
  `priority` VARCHAR(32) NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'open',
  `created_at` VARCHAR(40) NOT NULL,
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_ticket_number` (`ticket_number`),
  KEY `idx_sup_customer` (`customer_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `support_messages` (
  `id` VARCHAR(64) NOT NULL,
  `ticket_id` VARCHAR(64) NOT NULL,
  `sender_role` ENUM('customer', 'staff') NOT NULL,
  `sender_email` VARCHAR(191) NOT NULL,
  `visibility` ENUM('customer', 'internal') NOT NULL DEFAULT 'customer',
  `message` TEXT NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_smsg_ticket` (`ticket_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `data_requests` (
  `id` VARCHAR(64) NOT NULL,
  `user_email` VARCHAR(191) NOT NULL,
  `type` ENUM('export', 'deletion') NOT NULL,
  `notes` TEXT NOT NULL,
  `admin_note` TEXT DEFAULT NULL,
  `status` ENUM('received', 'in_review', 'completed', 'rejected') NOT NULL DEFAULT 'received',
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_dr_email` (`user_email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `staff_members` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `display_name` VARCHAR(160) NOT NULL,
  `role` ENUM('owner', 'admin', 'analyst', 'viewer') NOT NULL DEFAULT 'analyst',
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_staff_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `staff_invitations` (
  `id` VARCHAR(64) NOT NULL,
  `invited_email` VARCHAR(191) NOT NULL,
  `role` ENUM('admin', 'analyst', 'viewer') NOT NULL DEFAULT 'analyst',
  `expires_at` VARCHAR(40) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `platform_roles` (
  `id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `role` VARCHAR(40) NOT NULL,
  `status` ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  `granted_by` VARCHAR(191) NOT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_platform_role_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL,
  `actor` VARCHAR(191) NOT NULL,
  `actor_role` VARCHAR(64) NOT NULL DEFAULT 'anonymous',
  `action` VARCHAR(120) NOT NULL,
  `category` VARCHAR(48) NOT NULL DEFAULT 'system_modification',
  `severity` ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
  `outcome` ENUM('success', 'failure', 'denied') NOT NULL DEFAULT 'success',
  `entity_type` VARCHAR(64) NOT NULL,
  `entity_id` VARCHAR(120) NOT NULL,
  `organization_name` VARCHAR(200) NOT NULL DEFAULT '',
  `ip_address` VARCHAR(64) NOT NULL DEFAULT '',
  `user_agent` VARCHAR(255) NOT NULL DEFAULT '',
  `request_method` VARCHAR(12) NOT NULL DEFAULT '',
  `request_path` VARCHAR(191) NOT NULL DEFAULT '',
  `details_json` LONGTEXT DEFAULT NULL,
  `created_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_created` (`created_at`),
  KEY `idx_audit_logs_actor` (`actor`),
  KEY `idx_audit_logs_action` (`action`),
  KEY `idx_audit_logs_category` (`category`),
  KEY `idx_audit_logs_severity` (`severity`),
  KEY `idx_audit_logs_entity` (`entity_type`, `entity_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `visitor_sessions` (
  `id` VARCHAR(64) NOT NULL,
  `visitor_key` VARCHAR(64) NOT NULL,
  `session_key` VARCHAR(64) NOT NULL,
  `ip_address` VARCHAR(64) NOT NULL,
  `country_code` VARCHAR(8) NOT NULL DEFAULT 'IQ',
  `region` VARCHAR(80) NOT NULL DEFAULT '',
  `city` VARCHAR(80) NOT NULL DEFAULT '',
  `device_type` ENUM('desktop', 'mobile', 'tablet') NOT NULL DEFAULT 'desktop',
  `browser` VARCHAR(80) NOT NULL,
  `operating_system` VARCHAR(80) NOT NULL,
  `referrer_domain` VARCHAR(120) NOT NULL,
  `landing_page` VARCHAR(120) NOT NULL,
  `last_page` VARCHAR(120) NOT NULL,
  `page_views` INT NOT NULL DEFAULT 1,
  `inquiry_submitted` TINYINT(1) NOT NULL DEFAULT 0,
  `started_at` VARCHAR(40) NOT NULL,
  `last_seen_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_session_key` (`session_key`),
  KEY `idx_vis_last_seen` (`last_seen_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Core Operations Bootstrap Records (safe to re-run via INSERT IGNORE)
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO `users` (`email`, `name`, `phone`, `workspace_name`, `access_status`, `role`, `id_document_name`, `created_at`) VALUES
('fullremove2026@gmail.com', 'Full Remove Core Admin', '', 'Full Remove Operations', 'active', 'owner', NULL, DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `staff_members` (`id`, `email`, `display_name`, `role`, `status`) VALUES
('staff-core-admin', 'fullremove2026@gmail.com', 'Full Remove Core Admin', 'owner', 'active');

INSERT IGNORE INTO `platform_roles` (`id`, `email`, `role`, `status`, `granted_by`, `created_at`) VALUES
('pr-core-admin', 'fullremove2026@gmail.com', 'operations_admin', 'active', 'system', DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `clinic_wallets` (`id`, `zaincash_wallet`, `zaincash_label`, `qicard_wallet`, `qicard_label`, `fib_wallet`, `fib_label`, `default_currency`, `instructions`, `updated_by`, `updated_at`) VALUES
('default', '0780 558 6584', 'Full Remove ZainCash Merchant', '6218 0041 9204 8812', 'Full Remove QiCard Settlement', '4490 1280 0031 7742', 'Full Remove FIB (First Iraqi Bank)', 'USD', 'Transfer the exact USD deposit or installment amount to the wallet shown above, then enter the wallet transaction reference to auto-post your receipt.', 'system', DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `system_controls` (`id`, `zaincash_enabled`, `qicard_enabled`, `fib_enabled`, `gammal_tech_enabled`, `bank_transfer_enabled`, `card_transfer_enabled`, `cash_enabled`, `case_submissions_paused`, `case_pause_message`, `updated_by`, `updated_at`) VALUES
('default', 1, 1, 1, 1, 1, 1, 1, 0, '', 'system', DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'));
