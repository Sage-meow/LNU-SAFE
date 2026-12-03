<?php
require_once 'db.php';
header('Content-Type: application/json');

$sql = "
    SELECT
        r.report_id,
        r.ticket_number,
        r.location_id,
        r.item_id,
        r.defect_id,
        r.status_id,
        r.date_submitted,
        b.building_name,
        f.floor_name,
        l.spot_name,
        s.system_name,
        i.item_name,
        d.defect_name,
        u.urgency_id,
        u.urgency_name,
        u.urgency_color,
        rs.status_name,
        (
            SELECT rp.photo_path
            FROM report_photos rp
            WHERE rp.report_id = r.report_id
            ORDER BY rp.photo_id ASC
            LIMIT 1
        ) AS photo_path
    FROM reports r
    JOIN locations l       ON r.location_id = l.location_id
    JOIN floors f          ON l.floor_id = f.floor_id
    JOIN buildings b       ON f.building_id = b.building_id
    JOIN items i           ON r.item_id = i.item_id
    JOIN systems s         ON i.system_id = s.system_id
    JOIN defects d         ON r.defect_id = d.defect_id
    JOIN urgency_levels u  ON d.urgency_id = u.urgency_id
    JOIN report_statuses rs ON r.status_id = rs.status_id
    ORDER BY u.urgency_id ASC, r.date_submitted DESC
";

$result = $mysqli->query($sql);
echo json_encode($result->fetch_all(MYSQLI_ASSOC));