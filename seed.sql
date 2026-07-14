INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp1.jpg', 152660, 'image/jpeg', '2026-07-14T10:31:21.000Z', 'https://g7.at/upload/wp1.jpg'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp1.jpg');

INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp2.png', 966574, 'image/png', '2026-07-14T10:31:25.000Z', 'https://g7.at/upload/wp2.png'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp2.png');

INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp3.jpg', 277310, 'image/jpeg', '2026-07-14T10:31:32.000Z', 'https://g7.at/upload/wp3.jpg'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp3.jpg');

INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp4.jpg', 102250, 'image/jpeg', '2026-07-14T10:31:36.000Z', 'https://g7.at/upload/wp4.jpg'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp4.jpg');

INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp5.jpg', 38069, 'image/jpeg', '2026-07-14T10:31:39.000Z', 'https://g7.at/upload/wp5.jpg'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp5.jpg');

INSERT INTO files (name, size, mime_type, modified_at, link)
SELECT 'wp6.jpg', 722173, 'image/jpeg', '2026-07-14T10:31:44.000Z', 'https://g7.at/upload/wp6.jpg'
WHERE NOT EXISTS (SELECT 1 FROM files WHERE link = 'https://g7.at/upload/wp6.jpg');
