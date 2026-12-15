<?php
// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$uid = isset($_GET['uid']) ? trim($_GET['uid']) : '';

if (!preg_match('/^\d{5,13}$/', $uid)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid UID format']);
    exit;
}

$apiUrl = 'https://freefiresehokyabhai.vercel.app/info?uid=' . urlencode($uid);

// cURL preferred
if (function_exists('curl_init')) {
    $ch = curl_init($apiUrl);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT        => 10,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_USERAGENT      => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    ]);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    if ($response === false || $httpCode < 200 || $httpCode >= 300) {
        error_log('Free Fire API request failed: ' . $curlError . ' (HTTP ' . $httpCode . ')');
        http_response_code(502);
        echo json_encode(['error' => 'Failed to fetch player data']);
        exit;
    }

    echo $response;
    exit;
}

// Fallback: file_get_contents
$ctx = stream_context_create([
    'http' => [
        'timeout'       => 10,
        'user_agent'    => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    ],
]);

$response = @file_get_contents($apiUrl, false, $ctx);
if ($response !== false) {
    echo $response;
} else {
    error_log('Free Fire API request failed using file_get_contents');
    http_response_code(502);
    echo json_encode(['error' => 'Failed to fetch player data']);
}