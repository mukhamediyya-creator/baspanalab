CREATE TABLE listings (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 city TEXT NOT NULL CHECK(length(city)>0),
 price INTEGER NOT NULL CHECK(price>0 AND price<=100000000000),
 area REAL NOT NULL CHECK(area>0 AND area<=10000),
 rooms INTEGER NOT NULL CHECK(rooms>=1 AND rooms<=30),
 floor INTEGER CHECK(floor IS NULL OR (floor>=1 AND floor<=300)),
 floors INTEGER CHECK(floors IS NULL OR (floors>=1 AND floors<=300)),
 source TEXT NOT NULL UNIQUE,
 captured_at TEXT NOT NULL CHECK(length(captured_at)=10),
 CHECK(floor IS NULL OR floors IS NULL OR floor<=floors)
);
