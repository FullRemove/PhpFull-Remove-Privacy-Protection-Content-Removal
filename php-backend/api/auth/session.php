<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/_lib/bootstrap.php';
require_method('GET');

$user = get_session_user();
json_response(['user' => $user]);
