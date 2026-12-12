DROP INDEX IF EXISTS `booking_requests_active_slot_unique`;
CREATE UNIQUE INDEX `booking_requests_active_slot_unique` ON `booking_requests` (`session_date`, `session_time`) WHERE "booking_requests"."status" = 'CONFIRMED';
