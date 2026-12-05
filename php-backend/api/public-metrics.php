<?php
declare(strict_types=1);

require_once __DIR__ . '/_lib/bootstrap.php';
require_once __DIR__ . '/_lib/domain.php';
require_method('GET');

$pdo = db();
$totalCases = (int) $pdo->query('SELECT COUNT(*) FROM cases')->fetchColumn();
$resolvedCases = (int) $pdo->query("SELECT COUNT(*) FROM cases WHERE status IN ('resolved', 'closed')")->fetchColumn();
$activeCases = (int) $pdo->query("SELECT COUNT(*) FROM cases WHERE status NOT IN ('resolved', 'closed', 'rejected')")->fetchColumn();
$verifiedChecks = (int) $pdo->query('SELECT COUNT(*) FROM case_verifications')->fetchColumn();
$verifiedRemovals = (int) $pdo->query("SELECT COUNT(*) FROM case_verifications WHERE result = 'confirmed_removed'")->fetchColumn();
$archivedEvidence = (int) $pdo->query('SELECT COUNT(*) FROM case_evidence')->fetchColumn();

json_response([
    'totalCases' => $totalCases,
    'resolvedCases' => $resolvedCases,
    'verifiedRemovals' => $verifiedRemovals,
    'resolved_cases' => $resolvedCases,
    'active_cases' => $activeCases,
    'verified_checks' => $verifiedChecks,
    'archived_evidence' => $archivedEvidence,
    'supported_platforms' => 6,
    'system_controls' => get_public_system_controls($pdo),
]);
