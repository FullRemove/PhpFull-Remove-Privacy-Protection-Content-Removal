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
  `whatsapp_status` ENUM('none', 'opened', 'sent_confirmed') NOT NULL DEFAULT 'none',
  `admin_note` TEXT DEFAULT NULL,
  `reviewed_by` VARCHAR(191) DEFAULT NULL,
  `reviewed_at` VARCHAR(40) DEFAULT NULL,
  `submitted_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pay_customer` (`customer_email`),
  KEY `idx_pay_invoice` (`invoice_id`)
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
-- Initial Seed Records (safe to re-run via INSERT IGNORE)
-- ---------------------------------------------------------------------------

INSERT IGNORE INTO `users` (`email`, `name`, `phone`, `workspace_name`, `access_status`, `role`, `id_document_name`, `created_at`) VALUES
('sara@example.com', 'Sara Kareem', '+964 770 412 8890', 'Sara Studio Protection', 'active', 'customer', 'sara-national-id.pdf', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 18 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('noor@example.com', 'Noor Al-Mansoor', '+964 780 912 3340', 'Al-Mansoor Media', 'active', 'customer', 'noor-passport-scan.pdf', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 9 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('ops@fremove.com', 'Dara Barzani', '+964 780 558 6584', 'Full Remove Operations', 'active', 'owner', NULL, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 90 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `staff_members` (`id`, `email`, `display_name`, `role`, `status`) VALUES
('staff-1', 'ops@fremove.com', 'Dara Barzani', 'owner', 'active'),
('staff-2', 'amina@fremove.com', 'Amina Rashid', 'analyst', 'active'),
('staff-3', 'tariq@fremove.com', 'Tariq Saleh', 'viewer', 'active');

INSERT IGNORE INTO `platform_roles` (`id`, `email`, `role`, `status`, `granted_by`, `created_at`) VALUES
('pr-1', 'ops@fremove.com', 'operations_admin', 'active', 'system', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 90 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('pr-2', 'amina@fremove.com', 'case_manager', 'active', 'ops@fremove.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 45 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('pr-3', 'tariq@fremove.com', 'auditor', 'active', 'ops@fremove.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 20 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `inquiries` (`id`, `name`, `email`, `interest`, `message`, `language`, `status`, `created_at`) VALUES
('inq-seed-1', 'Harem Rasheed', 'harem@example.com', 'Fake Website & Brand Impersonation Removal', 'A cloned store domain is running ads using our company trademark.', 'en', 'new', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('inq-seed-2', 'Rebin Othman', 'rebin@example.com', 'Impostor Account Removal', 'Fake TikTok profile reposting private clinic clips to collect booking fees.', 'ku', 'reviewed', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `cases` (`id`, `case_number`, `customer_email`, `customer_name`, `title`, `platform`, `source_url`, `complaint_type`, `description`, `status`, `service_code`, `assigned_to`, `monitoring_enabled`, `last_monitored_at`, `submitted_at`, `updated_at`) VALUES
('case-1041', 'FR-2026-1041', 'sara@example.com', 'Sara Kareem', 'Impersonator Instagram profile using studio photos', 'Instagram', 'https://instagram.com/sara_studio_official_fake', 'impersonation', 'An unauthorized profile is reusing my photography portfolio and messaging clients asking for deposits.', 'submitted_to_platform', 'impostor_account', 'amina@fremove.com', 1, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('case-1038', 'FR-2026-1038', 'sara@example.com', 'Sara Kareem', 'Cloned e-commerce storefront imitating company branding', 'Website / Domain', 'https://sara-brand-store-demo.example', 'impersonation', 'Fraudulent website copying our logo, product descriptions, and contact footer to mislead customers.', 'needs_information', 'fake_website', NULL, 0, NULL, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('case-1040', 'FR-2026-1040', 'noor@example.com', 'Noor Al-Mansoor', 'Synthetic deepfake interview clip circulating on TikTok', 'TikTok', 'https://www.tiktok.com/@fake_clip_demo/video/98124', 'deepfake', 'Altered voice and likeness clip fabricated to impersonate our executive spokesperson.', 'reviewing', 'deepfake_video', NULL, 0, NULL, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('case-1022', 'FR-2026-1022', 'sara@example.com', 'Sara Kareem', 'Unauthorized commercial image repost on Facebook page', 'Facebook', 'https://facebook.com/example-repost/1022', 'copyright', 'Original studio campaign photograph republished without license.', 'resolved', 'image_removal', NULL, 1, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `case_evidence` (`id`, `case_id`, `title`, `category`, `reference_url`, `file_name`, `sha256_preview`, `has_encrypted_file`, `notes`, `uploaded_by_role`, `uploaded_by_email`, `created_at`) VALUES
('ev-1041-a', 'case-1041', 'Impersonation profile full-page capture', 'screenshot', 'https://instagram.com/sara_studio_official_fake', 'ig-impersonator-capture.png', 'a94e8f219c4d10b7', 0, 'Captured showing stolen studio avatar and bio.', 'customer', 'sara@example.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('ev-1041-b', 'case-1041', 'Official trademark & studio domain certificate', 'ownership_proof', NULL, 'sara-studio-brand-ownership.pdf', '7f11c0384e9021aa', 0, 'Verified match against registered profile domain.', 'staff', 'ops@fremove.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('ev-1038-a', 'case-1038', 'Cloned storefront checkout capture', 'screenshot', 'https://sara-brand-store-demo.example', 'cloned-checkout-capture.png', '5e29d10f92b3a844', 0, NULL, 'customer', 'sara@example.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('ev-1040-a', 'case-1040', 'Original keynote audio-visual reference', 'ownership_proof', 'https://almansoor.example/keynote-original', 'keynote-reference-frame.png', 'c403ab1829ef7109', 0, NULL, 'customer', 'noor@example.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `case_activity` (`id`, `case_id`, `activity_type`, `message`, `visibility`, `created_at`) VALUES
('act-1', 'case-1041', 'submitted', 'Case received with initial profile URL and evidence summary.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-2', 'case-1041', 'reviewing', 'Analyst verified impersonation evidence and brand ownership match.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-3', 'case-1041', 'submitted_to_platform', 'Official impersonation report submitted via platform portal (Ref #IG-88412).', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-4', 'case-1038', 'submitted', 'Case submitted for fake website & domain abuse review.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 7 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-5', 'case-1038', 'needs_information', 'Requested business registration or domain ownership confirmation for registrar abuse filing.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-8', 'case-1040', 'submitted', 'Deepfake & likeness case opened with source video URL.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-9', 'case-1040', 'reviewing', 'Specialist analyst comparing biometric source reference and upload metadata.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-6', 'case-1022', 'submitted', 'Copyright image removal request submitted.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('act-7', 'case-1022', 'resolved', 'Platform removed reported post and verification check confirmed URL is unavailable.', 'customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `case_messages` (`id`, `case_id`, `sender_role`, `sender_email`, `message`, `created_at`) VALUES
('msg-1', 'case-1041', 'staff', 'ops@fremove.com', 'We have documented the impersonation links and submitted the report through Instagram’s official impersonation channel. We will notify you as soon as Meta responds.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('msg-2', 'case-1038', 'staff', 'ops@fremove.com', 'To escalate this to the domain registrar and hosting provider, please reply with your official company domain or trademark registration number.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('msg-3', 'case-1040', 'customer', 'noor@example.com', 'Attached original keynote clip URL to prove voice/face tampering.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `case_submissions` (`id`, `case_id`, `platform`, `submission_channel`, `status`, `external_reference`, `response_summary`, `submitted_at`) VALUES
('sub-1', 'case-1041', 'Instagram', 'platform_portal', 'under_review', 'IG-88412', 'Acknowledged by Meta Rights & Impersonation queue.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('sub-2', 'case-1022', 'Facebook', 'web_form', 'action_taken', 'FB-DMCA-4920', 'Content removed following copyright ownership verification.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 10 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `case_verifications` (`id`, `case_id`, `result`, `checked_url`, `notes`, `checked_at`) VALUES
('ver-1', 'case-1022', 'confirmed_removed', 'https://facebook.com/example-repost/1022', 'Verified across public and signed-out views; post returns unavailable.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `notifications` (`id`, `user_email`, `title`, `body`, `is_read`, `created_at`) VALUES
('not-1', 'sara@example.com', 'Platform report submitted for FR-2026-1041', 'Our team filed an official impersonation report with Instagram (Ref #IG-88412).', 0, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('not-2', 'sara@example.com', 'Action needed on FR-2026-1038', 'Please confirm your business domain or registration document so we can finalize the registrar abuse report.', 0, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('not-3', 'sara@example.com', 'Removal verified for FR-2026-1022', 'Facebook confirmed action on your copyright report and our verification check confirmed removal.', 1, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `invoices` (`id`, `invoice_number`, `case_id`, `case_number`, `customer_email`, `service_code`, `service_name`, `amount_usd`, `status`, `created_at`) VALUES
('inv-1001', 'INV-2026-1001', 'case-1041', 'FR-2026-1041', 'sara@example.com', 'impostor_account', 'Impostor Account Removal', 150.00, 'paid', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('inv-1002', 'INV-2026-1002', 'case-1038', 'FR-2026-1038', 'sara@example.com', 'fake_website', 'Fake Website & Brand Impersonation Removal', 1500.00, 'unpaid', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('inv-1000', 'INV-2026-1000', 'case-1040', 'FR-2026-1040', 'noor@example.com', 'deepfake_video', 'Deepfake & AI-Generated Video Removal', 1000.00, 'pending_review', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `payments` (`id`, `invoice_id`, `invoice_number`, `customer_email`, `method`, `reference`, `amount_usd`, `status`, `whatsapp_status`, `reviewed_by`, `reviewed_at`, `submitted_at`) VALUES
('pay-2', 'inv-1000', 'INV-2026-1000', 'noor@example.com', 'bank_transfer', 'FIB-77492-ERB', 1000.00, 'pending_review', 'none', NULL, NULL, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('pay-1', 'inv-1001', 'INV-2026-1001', 'sara@example.com', 'bank_transfer', 'TXN-90281-KRD', 150.00, 'approved', 'sent_confirmed', 'ops@fremove.com', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `support_tickets` (`id`, `ticket_number`, `customer_email`, `subject`, `category`, `priority`, `status`, `created_at`, `updated_at`) VALUES
('sup-1', 'SUP-409', 'sara@example.com', 'Question about registrar abuse documentation for FR-2026-1038', 'takedown', 'normal', 'awaiting_customer', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('sup-2', 'SUP-410', 'noor@example.com', 'Confirm receipt of bank transfer FIB-77492-ERB', 'billing', 'high', 'open', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 45 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `support_messages` (`id`, `ticket_id`, `sender_role`, `sender_email`, `visibility`, `message`, `created_at`) VALUES
('smsg-1', 'sup-1', 'customer', 'sara@example.com', 'customer', 'Can I attach a PDF certificate of domain ownership instead of a trademark filing?', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('smsg-2', 'sup-1', 'staff', 'ops@fremove.com', 'customer', 'Yes — a WHOIS/registrar invoice showing your legal business name along with a screenshot of your official website is sufficient for the hosting abuse notice.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('smsg-3', 'sup-2', 'customer', 'noor@example.com', 'customer', 'We transferred $1,000 for INV-2026-1000 earlier today. Kindly confirm verification.', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 45 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `data_requests` (`id`, `user_email`, `type`, `notes`, `status`, `created_at`) VALUES
('dr-1', 'noor@example.com', 'export', 'Requesting compliance archive copy of case evidence logs.', 'received', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `audit_logs` (`id`, `actor`, `actor_role`, `action`, `category`, `severity`, `outcome`, `entity_type`, `entity_id`, `organization_name`, `ip_address`, `user_agent`, `request_method`, `request_path`, `details_json`, `created_at`) VALUES
('aud-1', 'ops@fremove.com', 'operations_admin', 'payment_review_approved', 'payment_billing', 'info', 'success', 'payment', 'pay-1', 'Sara Studio Protection', '127.0.0.1', 'Seed', 'POST', '/api/platform/operations.php', '{"invoice_number":"INV-2026-1001","previous_status":"pending_review","new_status":"approved","amount_usd":150}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 4 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-2', 'amina@fremove.com', 'case_manager', 'case_submitted_to_platform', 'case_workflow', 'info', 'success', 'case', 'FR-2026-1041', 'Sara Studio Protection', '127.0.0.1', 'Seed', 'POST', '/api/staff/case-submissions.php', '{"platform":"Instagram","external_reference":"IG-88412"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-03', 'ops@fremove.com', 'operations_admin', 'platform_role_granted', 'security_role', 'critical', 'success', 'platform_role', 'tariq@fremove.com', 'Full Remove Operations', '127.0.0.1', 'Seed', 'POST', '/api/platform/operations.php', '{"role":"auditor"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 20 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-04', 'sara@example.com', 'customer', 'user_authenticated', 'auth', 'info', 'success', 'auth', 'customer', 'Sara Studio Protection', '185.94.210.14', 'Seed', 'POST', '/api/auth/verify.php', '{"method":"otp"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 15 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-05', 'amina@fremove.com', 'case_manager', 'case_status_updated', 'case_workflow', 'info', 'success', 'case', 'FR-2026-1022', 'Sara Studio Protection', '127.0.0.1', 'Seed', 'POST', '/api/staff/case-action.php', '{"status":"resolved"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 6 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-06', 'sara@example.com', 'customer', 'user_login_failed', 'auth', 'warning', 'failure', 'auth', 'sara@example.com', 'Sara Studio Protection', '185.94.210.14', 'Seed', 'POST', '/api/auth/verify.php', '{"reason":"expired_otp"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 11 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-07', 'noor@example.com', 'customer', 'case_submitted', 'case_workflow', 'info', 'success', 'case', 'FR-2026-1040', 'Al-Mansoor Media', '94.200.45.88', 'Seed', 'POST', '/api/cases.php', '{"platform":"TikTok"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 3 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-08', 'tariq@fremove.com', 'auditor', 'platform_permission_denied', 'security_role', 'warning', 'denied', 'platform_action', 'staff_role_updated', 'Central Operations', '82.132.214.19', 'Seed', 'POST', '/api/platform/operations.php', '{"required_permission":"write_roles"}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 9 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-09', 'ops@fremove.com', 'operations_admin', 'watchlist_sweep_completed', 'case_workflow', 'info', 'success', 'case', 'watchlist', 'Full Remove Operations', '127.0.0.1', 'Seed', 'POST', '/api/staff/watchlist-sweep.php', '{"checked":2}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 DAY), '%Y-%m-%dT%H:%i:%s.000Z')),
('aud-seed-10', 'ops@fremove.com', 'operations_admin', 'user_sessions_revoked', 'deletion', 'critical', 'success', 'user', 'sara@example.com', 'Sara Studio Protection', '127.0.0.1', 'Seed', 'POST', '/api/platform/operations.php', '{"revoked_count":1}', DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 18 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));

INSERT IGNORE INTO `visitor_sessions` (`id`, `visitor_key`, `session_key`, `ip_address`, `country_code`, `region`, `city`, `device_type`, `browser`, `operating_system`, `referrer_domain`, `landing_page`, `last_page`, `page_views`, `inquiry_submitted`, `started_at`, `last_seen_at`) VALUES
('vis-1', 'v84f91a2', 's112c8e1', '185.94.210.14', 'IQ', 'Erbil', 'Erbil', 'desktop', 'Chrome 131', 'macOS', 'google.com', '/', '/#pricing', 4, 1, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 14 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 2 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z')),
('vis-2', 'v92a11c4', 's302f9b2', '94.200.45.88', 'AE', 'Dubai', 'Dubai', 'mobile', 'Safari 18', 'iOS', 'Direct', '/', '/#services', 3, 0, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 9 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z')),
('vis-3', 'v71b44e0', 's849a2d5', '82.132.214.19', 'GB', 'England', 'London', 'desktop', 'Firefox 132', 'Windows', 'linkedin.com', '/privacy', '/login', 2, 0, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 36 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 18 MINUTE), '%Y-%m-%dT%H:%i:%s.000Z')),
('vis-4', 'v39c88b7', 's552e1c9', '185.220.101.4', 'DE', 'Berlin', 'Berlin', 'desktop', 'Chrome 131', 'Linux', 'google.de', '/', '/#process', 5, 0, DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z'), DATE_FORMAT(DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 DAY), '%Y-%m-%dT%H:%i:%s.000Z'));
