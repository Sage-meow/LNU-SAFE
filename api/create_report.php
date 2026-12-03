<?php
require_once 'db.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$locationId = filter_input(INPUT_POST, 'location_id', FILTER_VALIDATE_INT);
$itemId     = filter_input(INPUT_POST, 'item_id', FILTER_VALIDATE_INT);
$defectId   = filter_input(INPUT_POST, 'defect_id', FILTER_VALIDATE_INT);

if (!$locationId || !$itemId || !$defectId) {
    http_response_code(400);
    echo json_encode(['error' => 'location_id, item_id, and defect_id are required']);
    exit;
}

if (empty($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['error' => 'A photo attachment is required']);
    exit;
}

$allowedMime = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mime = finfo_file($finfo, $_FILES['photo']['tmp_name']);
finfo_close($finfo);

if (!isset($allowedMime[$mime])) {
    http_response_code(400);
    echo json_encode(['error' => 'Only JPG, PNG, or WEBP images are allowed']);
    exit;
}

$uploadDir = __DIR__ . '/uploads';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0775, true);
}

$ext = $allowedMime[$mime];
$fileName = 'lnu_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
$targetPath = $uploadDir . '/' . $fileName;

if (!move_uploaded_file($_FILES['photo']['tmp_name'], $targetPath)) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save uploaded photo']);
    exit;
}

try {
    $mysqli->begin_transaction();

    $statusResult = $mysqli->query("SELECT status_id FROM report_statuses ORDER BY status_id ASC LIMIT 1");
    $statusRow = $statusResult->fetch_assoc();
    $statusId = (int)($statusRow['status_id'] ?? 1);

    $ticketNumber = 'LNU-' . str_pad((string)random_int(1, 9999), 4, '0', STR_PAD_LEFT);

    $stmtReport = $mysqli->prepare("
        INSERT INTO reports (ticket_number, location_id, item_id, defect_id, status_id)
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmtReport->bind_param('siiii', $ticketNumber, $locationId, $itemId, $defectId, $statusId);
    $stmtReport->execute();
    $reportId = (int)$mysqli->insert_id;
    $stmtReport->close();

    $relativePhotoPath = 'uploads/' . $fileName;
    $stmtPhoto = $mysqli->prepare("
        INSERT INTO report_photos (report_id, photo_path)
        VALUES (?, ?)
    ");
    $stmtPhoto->bind_param('is', $reportId, $relativePhotoPath);
    $stmtPhoto->execute();
    $stmtPhoto->close();

    $mysqli->commit();

    http_response_code(201);
    echo json_encode([
        'report_id'     => $reportId,
        'ticket_number' => $ticketNumber,
        'photo_path'    => $relativePhotoPath,
    ]);
} catch (Throwable $e) {
    $mysqli->rollback();
    if (file_exists($targetPath)) {
        unlink($targetPath);
    }
    http_response_code(500);
    echo json_encode(['error' => 'Could not create report']);
}