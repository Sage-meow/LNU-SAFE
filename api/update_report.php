<?php
require_once 'db.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && $_SERVER['REQUEST_METHOD'] !== 'PATCH') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true) ?? [];
$reportId = isset($data['report_id']) ? (int)$data['report_id'] : 0;

if ($reportId <= 0) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid report_id']);
    exit;
}

try {
    $mysqli->begin_transaction();

    if (!empty($data['defect_id'])) {
        $newDefectId = (int)$data['defect_id'];
        $stmt = $mysqli->prepare("UPDATE reports SET defect_id = ? WHERE report_id = ?");
        $stmt->bind_param('ii', $newDefectId, $reportId);
        $stmt->execute();
        $stmt->close();
    }

    if (!empty($data['completed'])) {
        $res = $mysqli->query("SELECT status_id FROM report_statuses WHERE status_name = 'Completed' LIMIT 1");
        $row = $res->fetch_assoc();
        if ($row) {
            $doneId = (int)$row['status_id'];
            $stmt = $mysqli->prepare("UPDATE reports SET status_id = ? WHERE report_id = ?");
            $stmt->bind_param('ii', $doneId, $reportId);
            $stmt->execute();
            $stmt->close();
        }
    } elseif (isset($data['completed']) && $data['completed'] === false) {
        $res = $mysqli->query("SELECT status_id FROM report_statuses WHERE status_name = 'Open' LIMIT 1");
        $row = $res->fetch_assoc();
        if ($row) {
            $openId = (int)$row['status_id'];
            $stmt = $mysqli->prepare("UPDATE reports SET status_id = ? WHERE report_id = ?");
            $stmt->bind_param('ii', $openId, $reportId);
            $stmt->execute();
            $stmt->close();
        }
    } elseif (!empty($data['status_id'])) {
        $statusId = (int)$data['status_id'];
        $stmt = $mysqli->prepare("UPDATE reports SET status_id = ? WHERE report_id = ?");
        $stmt->bind_param('ii', $statusId, $reportId);
        $stmt->execute();
        $stmt->close();
    }

    if (!empty($data['urgency_id'])) {
        $urgencyId = (int)$data['urgency_id'];
        $stmt = $mysqli->prepare("
            UPDATE defects d
            JOIN reports r ON r.defect_id = d.defect_id
            SET d.urgency_id = ?
            WHERE r.report_id = ?
        ");
        $stmt->bind_param('ii', $urgencyId, $reportId);
        $stmt->execute();
        $stmt->close();
    }

    $mysqli->commit();
    echo json_encode(['success' => true]);
} catch (Throwable $e) {
    $mysqli->rollback();
    http_response_code(500);
    echo json_encode(['error' => 'Failed to update report']);
}