
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE buildings (
    building_id   INT          NOT NULL AUTO_INCREMENT,
    building_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (building_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE floors (
    floor_id    INT          NOT NULL AUTO_INCREMENT,
    building_id INT          NOT NULL,
    floor_name  VARCHAR(100) NOT NULL,
    PRIMARY KEY (floor_id),
    CONSTRAINT fk_floors_building
        FOREIGN KEY (building_id) REFERENCES buildings (building_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE locations (
    location_id INT          NOT NULL AUTO_INCREMENT,
    floor_id    INT          NOT NULL,
    spot_name   VARCHAR(100) NOT NULL,
    PRIMARY KEY (location_id),
    CONSTRAINT fk_locations_floor
        FOREIGN KEY (floor_id) REFERENCES floors (floor_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE systems (
    system_id   INT          NOT NULL AUTO_INCREMENT,
    system_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (system_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE items (
    item_id   INT          NOT NULL AUTO_INCREMENT,
    system_id INT          NOT NULL,
    item_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (item_id),
    CONSTRAINT fk_items_system
        FOREIGN KEY (system_id) REFERENCES systems (system_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE urgency_levels (
    urgency_id    INT          NOT NULL AUTO_INCREMENT,
    urgency_name  VARCHAR(50)  NOT NULL,
    urgency_color VARCHAR(20)  NOT NULL,
    PRIMARY KEY (urgency_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE defects (
    defect_id   INT          NOT NULL AUTO_INCREMENT,
    urgency_id  INT          NOT NULL,
    defect_name VARCHAR(150) NOT NULL,
    PRIMARY KEY (defect_id),
    CONSTRAINT fk_defects_urgency
        FOREIGN KEY (urgency_id) REFERENCES urgency_levels (urgency_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_statuses (
    status_id   INT         NOT NULL AUTO_INCREMENT,
    status_name VARCHAR(50) NOT NULL,
    PRIMARY KEY (status_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE reports (
    report_id      INT         NOT NULL AUTO_INCREMENT,
    ticket_number  VARCHAR(50) NOT NULL,
    location_id    INT         NOT NULL,
    item_id        INT         NOT NULL,
    defect_id      INT         NOT NULL,
    status_id      INT         NOT NULL,
    date_submitted DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (report_id),
    UNIQUE KEY uq_reports_ticket (ticket_number),
    CONSTRAINT fk_reports_location
        FOREIGN KEY (location_id) REFERENCES locations (location_id),
    CONSTRAINT fk_reports_item
        FOREIGN KEY (item_id) REFERENCES items (item_id),
    CONSTRAINT fk_reports_defect
        FOREIGN KEY (defect_id) REFERENCES defects (defect_id),
    CONSTRAINT fk_reports_status
        FOREIGN KEY (status_id) REFERENCES report_statuses (status_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE report_photos (
    photo_id      INT          NOT NULL AUTO_INCREMENT,
    report_id     INT          NOT NULL,
    photo_path    VARCHAR(255) NOT NULL,
    date_uploaded DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (photo_id),
    CONSTRAINT fk_photos_report
        FOREIGN KEY (report_id) REFERENCES reports (report_id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;



CREATE INDEX idx_reports_status   ON reports (status_id);
CREATE INDEX idx_reports_location ON reports (location_id);
CREATE INDEX idx_reports_item     ON reports (item_id);
CREATE INDEX idx_reports_defect   ON reports (defect_id);
CREATE INDEX idx_reports_date     ON reports (date_submitted);

SET FOREIGN_KEY_CHECKS = 1;