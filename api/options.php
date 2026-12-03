<?php
require_once 'db.php';
header('Content-Type: application/json');

function fetchAllRows(mysqli $mysqli, string $sql): array {
    $result = $mysqli->query($sql);
    return $result->fetch_all(MYSQLI_ASSOC);
}

echo json_encode([
    'buildings' => fetchAllRows($mysqli, "SELECT * FROM buildings ORDER BY building_name"),
    'floors'    => fetchAllRows($mysqli, "SELECT * FROM floors ORDER BY floor_id"),
    'locations' => fetchAllRows($mysqli, "SELECT * FROM locations ORDER BY spot_name"),
    'systems'   => fetchAllRows($mysqli, "SELECT * FROM systems ORDER BY system_id"),
    'items'     => fetchAllRows($mysqli, "SELECT * FROM items ORDER BY item_id"),
    'defects'   => fetchAllRows($mysqli, "
        SELECT d.*, u.urgency_name, u.urgency_color
        FROM defects d
        JOIN urgency_levels u ON d.urgency_id = u.urgency_id
        ORDER BY d.defect_id
    "),
    'urgencies' => fetchAllRows($mysqli, "SELECT * FROM urgency_levels ORDER BY urgency_id"),
]);