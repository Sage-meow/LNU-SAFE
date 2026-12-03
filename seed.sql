USE lnu_safe; -- or your database name

INSERT INTO urgency_levels (urgency_name, urgency_color) VALUES
('High', '#dc2626'),
('Medium', '#eab308'),
('Low', '#16a34a');

INSERT INTO report_statuses (status_name) VALUES
('Open'),
('In Review'),
('Completed');

INSERT INTO buildings (building_name) VALUES
('ORC'), ('HRDC'), ('Admin');

INSERT INTO floors (building_id, floor_name) VALUES
(1, '1st Floor'), (1, '2nd Floor'),
(2, '1st Floor'), (2, '2nd Floor'),
(3, '1st Floor');

INSERT INTO locations (floor_id, spot_name) VALUES
(1, 'ORC 19'), (1, 'Hallway'), (2, 'Comfort Room'),
(3, 'HRDC Lab 1'), (4, 'Faculty Lounge'),
(5, 'Registrar Front Desk');

INSERT INTO systems (system_name) VALUES
('Electrical'),
('Plumbing & Water'),
('Cooling & Air'),
('Furniture'),
('Building Structure'),
('Classroom Tech');

INSERT INTO items (system_id, item_name) VALUES
(1, 'Light / Bulb'), (1, 'Power Outlet'), (1, 'Switch'), (1, 'Breaker / Panel'), (1, 'Exposed Wire'), (1, 'Emergency Light'),
(2, 'Faucet'), (2, 'Toilet Bowl'), (2, 'Urinal'), (2, 'Sink / Lavatory'), (2, 'Floor Drain'), (2, 'Water Pipe'),
(3, 'Electric Fan'), (3, 'Aircon'), (3, 'Exhaust Fan'), (3, 'Aircon Remote / Switch'), (3, 'Window Vent'), (3, 'Aircon Drain'),
(4, 'Student Armchair'), (4, 'Teacher\'s Table'), (4, 'Whiteboard / Chalkboard'), (4, 'Cabinet / Locker'), (4, 'Window Glass / Jalousie'), (4, 'Curtain / Blinds'),
(5, 'Door / Door Knob'), (5, 'Ceiling'), (5, 'Wall'), (5, 'Floor'), (5, 'Tiles / Roof'), (5, 'Gutter / Stairs / Railing'),
(6, 'Smart TV / Monitor'), (6, 'Projector'), (6, 'HDMI / VGA Port'), (6, 'Speaker / Audio'), (6, 'Wi-Fi Router'), (6, 'Microphone');

-- urgency_id: 1 = High, 2 = Medium, 3 = Low
INSERT INTO defects (urgency_id, defect_name) VALUES
(1, 'Exposed / Sparking / Hazardous'),
(1, 'Leaking / Flooding / Collapsed'),
(2, 'Not Turning On / No Power / No Water'),
(2, 'Clogged / Overflowing / Weak Output'),
(3, 'Broken / Cracked / Torn'),
(3, 'Loose / Stuck / Noisy');