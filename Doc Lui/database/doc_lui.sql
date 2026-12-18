CREATE DATABASE  IF NOT EXISTS `doc_lui` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `doc_lui`;
-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: doc_lui
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `account_locks`
--

DROP TABLE IF EXISTS `account_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `account_locks` (
  `profile_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_attempts` int NOT NULL DEFAULT '0',
  `locked_until` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`profile_id`),
  CONSTRAINT `account_locks_profile_fk` FOREIGN KEY (`profile_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_locks`
--

LOCK TABLES `account_locks` WRITE;
/*!40000 ALTER TABLE `account_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `account_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `appointment_status_audit`
--

DROP TABLE IF EXISTS `appointment_status_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointment_status_audit` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `appointment_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `previous_status` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `new_status` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `previous_date` date DEFAULT NULL,
  `new_date` date DEFAULT NULL,
  `previous_time` time DEFAULT NULL,
  `new_time` time DEFAULT NULL,
  `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `appointment_status_audit_appointment_idx` (`appointment_id`,`changed_at`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointment_status_audit`
--

LOCK TABLES `appointment_status_audit` WRITE;
/*!40000 ALTER TABLE `appointment_status_audit` DISABLE KEYS */;
INSERT INTO `appointment_status_audit` VALUES (1,'b28fc923-431e-4af8-85e7-a57adbc4ac69','Pending','Accepted','2026-12-07','2026-12-07','09:00:00','09:00:00','2026-12-06 15:00:09'),(2,'d80fae56-bbc9-4652-b66a-97fdb66cbd36','Pending','Accepted','2026-12-08','2026-12-08','09:00:00','09:00:00','2026-12-06 15:00:10'),(3,'c65204b1-c614-4679-a1a6-aa210e18bc86','Pending','Cancelled','2026-12-07','2026-12-07','09:00:00','09:00:00','2026-12-06 15:22:29'),(4,'16916382-57c3-4505-9fab-23d457de5570','Pending','Accepted','2026-12-23','2026-12-23','09:00:00','09:00:00','2026-12-06 15:29:09'),(5,'ba493b73-61fd-4c7a-8a38-c4cb2b886a27','Pending','Rescheduled','2026-12-17','2026-12-18','09:00:00','14:00:00','2026-12-07 13:45:04'),(6,'912c05e4-cff9-4df2-a628-a77355876bfd','Pending','Accepted','2026-12-15','2026-12-15','09:00:00','09:00:00','2026-12-07 13:45:10');
/*!40000 ALTER TABLE `appointment_status_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `appointments`
--

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointments` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `client_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_name` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `owner_phone` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `owner_email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `pet_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `pet_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `service_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `service_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `appointment_date` date NOT NULL,
  `appointment_time` time NOT NULL,
  `notes` varchar(2000) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `status` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pending',
  `admin_message` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `appointments_client_idx` (`client_id`),
  KEY `appointments_service_idx` (`service_id`),
  KEY `appointments_created_idx` (`created_at`),
  CONSTRAINT `appointments_client_fk` FOREIGN KEY (`client_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE,
  CONSTRAINT `appointments_service_fk` FOREIGN KEY (`service_id`) REFERENCES `services` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointments`
--

LOCK TABLES `appointments` WRITE;
/*!40000 ALTER TABLE `appointments` DISABLE KEYS */;
INSERT INTO `appointments` VALUES ('912c05e4-cff9-4df2-a628-a77355876bfd','e3215904-6f88-412e-a1c9-26f3aef94cfd','Yeng','09123456789','brillanteerna@gmail.com','igit','Dog','47e3b2cc-43c6-40d9-bbb3-f41b3115092b','Pet grooming and pet boarding','2026-12-15','09:00:00','adawdasdawdsad','Accepted','Your appointment request has been accepted.','2026-12-07 13:44:13','2026-12-07 13:45:10'),('b28fc923-431e-4af8-85e7-a57adbc4ac69','85ab1381-7398-4fcb-b23a-6e6a45b43cfc','Boggs','09124049005','deblenjm10@gmail.com','uno','Dog','47e3b2cc-43c6-40d9-bbb3-f41b3115092b','Pet grooming and pet boarding','2026-12-07','09:00:00','ffasdafeawf','Accepted','Your appointment request has been accepted.','2026-12-06 14:41:52','2026-12-06 15:00:09'),('ba493b73-61fd-4c7a-8a38-c4cb2b886a27','e3215904-6f88-412e-a1c9-26f3aef94cfd','Yeng','09123456789','brillanteerna@gmail.com','asdaw','Dog','47e3b2cc-43c6-40d9-bbb3-f41b3115092b','Pet grooming and pet boarding','2026-12-18','14:00:00','awdsadwdsadw','Rescheduled','The clinic has rescheduled your visit to the date and time shown.','2026-12-06 15:41:05','2026-12-07 13:45:04');
/*!40000 ALTER TABLE `appointments` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `appointments_before_insert` BEFORE INSERT ON `appointments` FOR EACH ROW BEGIN
  IF appointment_has_active_conflict(
    NEW.service_id,
    NEW.appointment_date,
    NEW.appointment_time,
    NULL
  ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'This service is already booked at the requested date and time.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `appointments_before_update` BEFORE UPDATE ON `appointments` FOR EACH ROW BEGIN
  IF NEW.status NOT IN ('Declined', 'Cancelled')
    AND appointment_has_active_conflict(
      NEW.service_id,
      NEW.appointment_date,
      NEW.appointment_time,
      NEW.id
    ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'This service is already booked at the requested date and time.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `appointments_status_audit` AFTER UPDATE ON `appointments` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status
    OR OLD.appointment_date <> NEW.appointment_date
    OR OLD.appointment_time <> NEW.appointment_time THEN
    INSERT INTO appointment_status_audit (
      appointment_id,
      previous_status,
      new_status,
      previous_date,
      new_date,
      previous_time,
      new_time
    ) VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      OLD.appointment_date,
      NEW.appointment_date,
      OLD.appointment_time,
      NEW.appointment_time
    );
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `catalog_images`
--

DROP TABLE IF EXISTS `catalog_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `catalog_images` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('services','medicines') COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_data` mediumblob NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `catalog_images`
--

LOCK TABLES `catalog_images` WRITE;
/*!40000 ALTER TABLE `catalog_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `catalog_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `login_attempts`
--

DROP TABLE IF EXISTS `login_attempts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `login_attempts` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `profile_id` char(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `identifier` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `successful` tinyint(1) NOT NULL DEFAULT '0',
  `attempted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `login_attempts_profile_idx` (`profile_id`,`attempted_at`),
  KEY `login_attempts_cleanup_idx` (`attempted_at`),
  CONSTRAINT `login_attempts_profile_fk` FOREIGN KEY (`profile_id`) REFERENCES `profiles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `login_attempts`
--

LOCK TABLES `login_attempts` WRITE;
/*!40000 ALTER TABLE `login_attempts` DISABLE KEYS */;
INSERT INTO `login_attempts` VALUES (1,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 05:35:45'),(2,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 14:42:40'),(3,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 14:50:07'),(4,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 14:55:03'),(5,'aafd584d-98dc-4834-9a01-5064205fc5a0','dvmlouie12@gmail.com','::1',1,'2026-12-06 14:59:43'),(6,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 15:15:36'),(7,'aafd584d-98dc-4834-9a01-5064205fc5a0','dvmlouie12@gmail.com','::1',1,'2026-12-06 15:28:07'),(8,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 15:30:30'),(9,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-06 15:40:29'),(10,NULL,'debelenjm31@gmail.com','::1',0,'2026-12-06 15:41:26'),(11,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-07 13:43:46'),(12,'aafd584d-98dc-4834-9a01-5064205fc5a0','dvmlouie12@gmail.com','::1',1,'2026-12-07 13:44:32'),(13,'e3215904-6f88-412e-a1c9-26f3aef94cfd','brillanteerna@gmail.com','::1',1,'2026-12-07 13:46:41'),(14,'aafd584d-98dc-4834-9a01-5064205fc5a0','dvmlouie12@gmail.com','::1',1,'2026-12-07 13:49:33'),(15,'aafd584d-98dc-4834-9a01-5064205fc5a0','dvmlouie12@gmail.com','::1',1,'2026-12-07 13:53:16');
/*!40000 ALTER TABLE `login_attempts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `medicines`
--

DROP TABLE IF EXISTS `medicines`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `medicines` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `purpose` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `image_path` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `availability` enum('available','out_of_stock') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'available',
  `display_order` int NOT NULL DEFAULT '0',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `medicines`
--

LOCK TABLES `medicines` WRITE;
/*!40000 ALTER TABLE `medicines` DISABLE KEYS */;
INSERT INTO `medicines` VALUES ('0a0cfc3f-78e1-4cd7-a54a-1e8867765673','Amoxicillin-clavulanate','A veterinarian-prescribed antibiotic used for certain bacterial infections.','','available',1,'2026-12-05 18:30:01'),('2978eebc-aa93-4662-8225-8706cae96faf','Meloxicam','A veterinarian-prescribed anti-inflammatory medicine used to help manage pain and inflammation.','','available',2,'2026-12-05 16:54:48'),('2b20e9a1-23ad-47b6-b5fa-e1507399ba7e','Gabapentin','A prescription medicine veterinarians may use as part of pain management or for specific nerve-related conditions.','','available',3,'2026-12-07 13:53:59'),('969f314c-1546-4779-bafe-1c7470133ed3','Pyrantel pamoate','An antiparasitic medicine used to treat certain intestinal roundworms and hookworms.','','available',5,'2026-12-05 16:54:48'),('b355303d-7497-4050-919f-44d2262b9057','Prednisolone','A corticosteroid veterinarians may prescribe for selected inflammatory, allergic, or immune-related conditions.','','available',4,'2026-12-05 16:54:48'),('f2d9600a-1470-47a5-a76d-c7fc7d79ea25','Praziquantel','An antiparasitic medicine used to treat tapeworm infections.','','available',6,'2026-12-05 16:54:48');
/*!40000 ALTER TABLE `medicines` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_resets`
--

DROP TABLE IF EXISTS `password_resets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_resets` (
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `profile_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `password_resets_profile_fk` (`profile_id`),
  KEY `password_resets_expiry_idx` (`expires_at`),
  CONSTRAINT `password_resets_profile_fk` FOREIGN KEY (`profile_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_resets`
--

LOCK TABLES `password_resets` WRITE;
/*!40000 ALTER TABLE `password_resets` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_resets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `profiles`
--

DROP TABLE IF EXISTS `profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `profiles` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `normalized_username` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('client','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'client',
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `address` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `normalized_username` (`normalized_username`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `profiles`
--

LOCK TABLES `profiles` WRITE;
/*!40000 ALTER TABLE `profiles` DISABLE KEYS */;
INSERT INTO `profiles` VALUES ('2a27e0ae-8f83-4616-906c-62b474beb4e8','db31','db31','boggs123@gmail.com','client','$2b$12$rJx7006NvCdGsoUNHYl8K.zjpqiDzpGYPhmT5WKT43BBvbqn7zlJS','','','2026-12-06 15:41:58','2026-12-06 15:41:58'),('85ab1381-7398-4fcb-b23a-6e6a45b43cfc','Boggs','boggs','deblenjm10@gmail.com','client','$2b$12$5W3VRICySxghSbpYor9DEufATyzCGbjoZ/Vt.wWL60OyE5XQ2y1LC','09124049005','Poblacion','2026-12-06 14:41:02','2026-12-06 14:41:26'),('aafd584d-98dc-4834-9a01-5064205fc5a0','clinicadmin','clinicadmin','dvmlouie12@gmail.com','admin','$2b$12$oY.C0co2g1.Ar0zuHN5yhuENsXM0NV7sTDsIQrg.n0lwDskPuhWQq','09203216534','North Centro, Sipocot, Camarines Sur','2026-12-05 17:11:26','2026-12-07 13:55:00'),('e3215904-6f88-412e-a1c9-26f3aef94cfd','Yeng','yeng','brillanteerna@gmail.com','client','$2b$12$TZ0WOlqYH3gzrG5p1mlNh.pZL/2EVrlqkfUNyCgg596V/sKQjrBTW','09123456789','puro batia, libmanan, camarines sur','2026-12-05 17:26:24','2026-12-06 15:40:48');
/*!40000 ALTER TABLE `profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `description` varchar(1000) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `image_path` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `display_order` int NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `title` (`title`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES ('3a3fddcf-5962-4c0a-b250-48a5c67af153','Check-ups and consultation','Wellness','Physical examinations, health assessment, and personalized veterinary advice.','consultation.jpg',1,3,'2026-12-05 16:54:48','2026-12-05 16:54:48'),('47e3b2cc-43c6-40d9-bbb3-f41b3115092b','Pet grooming and pet boarding','Grooming & boarding','Professional pet grooming and comfortable boarding for dogs and cats.','pet-grooming.jpg',1,2,'2026-12-05 16:54:48','2026-12-05 16:54:48'),('90f9c0df-4336-4f82-b222-d079d2359120','Major and minor surgeries','Surgery','Safe surgical care for major and minor procedures, with guidance throughout recovery.','surgery.jpg',1,1,'2026-12-05 16:54:48','2026-12-05 16:54:48'),('bfd369c0-5f2d-49b0-8d26-a342e8a7b280','Laboratory, blood test, and ultrasound','Diagnostics','Laboratory testing, blood tests, and ultrasound imaging to support diagnosis and treatment.','ultrasound.jpg',1,4,'2026-12-05 16:54:48','2026-12-07 13:54:15');
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `web_sessions`
--

DROP TABLE IF EXISTS `web_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `web_sessions` (
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `profile_id` char(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` timestamp NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token_hash`),
  KEY `web_sessions_profile_fk` (`profile_id`),
  KEY `web_sessions_expiry_idx` (`expires_at`),
  CONSTRAINT `web_sessions_profile_fk` FOREIGN KEY (`profile_id`) REFERENCES `profiles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `web_sessions`
--

LOCK TABLES `web_sessions` WRITE;
/*!40000 ALTER TABLE `web_sessions` DISABLE KEYS */;
INSERT INTO `web_sessions` VALUES ('09176f9b80cc5f179820b04913a928d83ab19492861433b772bab1c20b41ec03','aafd584d-98dc-4834-9a01-5064205fc5a0','2026-12-14 13:53:16','2026-12-07 13:53:16'),('0d78506322f82a5dbc310bde58eacad5404b725e038424ea89b10a8c83055954','e3215904-6f88-412e-a1c9-26f3aef94cfd','2026-12-13 05:35:45','2026-12-06 05:35:45'),('6124876ea61580e815396675035103cac9f90ea121350967d172157023d89b10','e3215904-6f88-412e-a1c9-26f3aef94cfd','2026-12-13 14:42:40','2026-12-06 14:42:40'),('a78b24c9da8e219dc47e9be16ff2e1e07412c1960ef2eb38e7189dd579d6d4e6','aafd584d-98dc-4834-9a01-5064205fc5a0','2026-12-12 18:57:18','2026-12-05 18:57:18');
/*!40000 ALTER TABLE `web_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 'doc_lui'
--
/*!50106 SET @save_time_zone= @@TIME_ZONE */ ;
/*!50106 DROP EVENT IF EXISTS `cleanup_expired_auth_tokens` */;
DELIMITER ;;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;;
/*!50003 SET character_set_client  = cp850 */ ;;
/*!50003 SET character_set_results = cp850 */ ;;
/*!50003 SET collation_connection  = cp850_general_ci */ ;;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;;
/*!50003 SET @saved_time_zone      = @@time_zone */ ;;
/*!50003 SET time_zone             = 'SYSTEM' */ ;;
/*!50106 CREATE*/ /*!50117 DEFINER=`root`@`localhost`*/ /*!50106 EVENT `cleanup_expired_auth_tokens` ON SCHEDULE EVERY 1 DAY STARTS '2026-12-06 13:17:55' ON COMPLETION NOT PRESERVE ENABLE DO CALL sp_cleanup_expired_tokens() */ ;;
/*!50003 SET time_zone             = @saved_time_zone */ ;;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;;
/*!50003 SET character_set_client  = @saved_cs_client */ ;;
/*!50003 SET character_set_results = @saved_cs_results */ ;;
/*!50003 SET collation_connection  = @saved_col_connection */ ;;
/*!50106 DROP EVENT IF EXISTS `cleanup_old_login_attempts` */;;
DELIMITER ;;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;;
/*!50003 SET character_set_client  = utf8mb4 */ ;;
/*!50003 SET character_set_results = utf8mb4 */ ;;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;;
/*!50003 SET @saved_time_zone      = @@time_zone */ ;;
/*!50003 SET time_zone             = 'SYSTEM' */ ;;
/*!50106 CREATE*/ /*!50117 DEFINER=`root`@`localhost`*/ /*!50106 EVENT `cleanup_old_login_attempts` ON SCHEDULE EVERY 1 DAY STARTS '2026-12-06 13:18:55' ON COMPLETION NOT PRESERVE ENABLE DO DELETE FROM login_attempts WHERE attempted_at < DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 90 DAY) */ ;;
/*!50003 SET time_zone             = @saved_time_zone */ ;;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;;
/*!50003 SET character_set_client  = @saved_cs_client */ ;;
/*!50003 SET character_set_results = @saved_cs_results */ ;;
/*!50003 SET collation_connection  = @saved_col_connection */ ;;
DELIMITER ;
/*!50106 SET TIME_ZONE= @save_time_zone */ ;

--
-- Dumping routines for database 'doc_lui'
--
/*!50003 DROP FUNCTION IF EXISTS `appointment_has_active_conflict` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` FUNCTION `appointment_has_active_conflict`(
  p_service_id CHAR(36),
  p_appointment_date DATE,
  p_appointment_time TIME,
  p_exclude_id CHAR(36)
) RETURNS tinyint(1)
    READS SQL DATA
    DETERMINISTIC
BEGIN
  DECLARE conflict_count INT;
  SELECT COUNT(*)
  INTO conflict_count
  FROM appointments
  WHERE service_id = p_service_id
    AND appointment_date = p_appointment_date
    AND appointment_time = p_appointment_time
    AND status NOT IN ('Declined', 'Cancelled')
    AND (p_exclude_id IS NULL OR id <> p_exclude_id);
  RETURN conflict_count > 0;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_cleanup_expired_tokens` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_cleanup_expired_tokens`()
BEGIN
  DELETE FROM password_resets WHERE expires_at <= CURRENT_TIMESTAMP;
  DELETE FROM web_sessions WHERE expires_at <= CURRENT_TIMESTAMP;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_record_failed_login` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_record_failed_login`(
  IN p_profile_id CHAR(36),
  IN p_identifier VARCHAR(254),
  IN p_ip_address VARCHAR(45)
)
BEGIN
  DECLARE v_attempts INT DEFAULT 0;
  DECLARE v_locked_until TIMESTAMP;

  INSERT INTO login_attempts (profile_id, identifier, ip_address, successful)
  VALUES (p_profile_id, LEFT(COALESCE(p_identifier, ''), 254), LEFT(COALESCE(p_ip_address, ''), 45), FALSE);

  IF p_profile_id IS NOT NULL THEN
    INSERT IGNORE INTO account_locks (profile_id, failed_attempts, locked_until)
    VALUES (p_profile_id, 0, NULL);

    SELECT failed_attempts, locked_until
    INTO v_attempts, v_locked_until
    FROM account_locks
    WHERE profile_id = p_profile_id;

    IF v_locked_until IS NOT NULL AND v_locked_until <= CURRENT_TIMESTAMP THEN
      SET v_attempts = 1;
      SET v_locked_until = NULL;
    ELSE
      SET v_attempts = v_attempts + 1;
    END IF;

    IF v_attempts >= 5 THEN
      SET v_locked_until = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 15 MINUTE);
    END IF;

    UPDATE account_locks
    SET failed_attempts = v_attempts,
        locked_until = v_locked_until
    WHERE profile_id = p_profile_id;
  END IF;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_reset_failed_login` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_reset_failed_login`(IN p_profile_id CHAR(36))
BEGIN
  DELETE FROM account_locks WHERE profile_id = p_profile_id;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 DROP PROCEDURE IF EXISTS `sp_update_appointment_status` */;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = cp850 */ ;
/*!50003 SET character_set_results = cp850 */ ;
/*!50003 SET collation_connection  = cp850_general_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_update_appointment_status`(
  IN p_appointment_id CHAR(36),
  IN p_status VARCHAR(40),
  IN p_appointment_date DATE,
  IN p_appointment_time TIME,
  IN p_admin_message VARCHAR(1000)
)
BEGIN
  UPDATE appointments
  SET status = p_status,
      appointment_date = p_appointment_date,
      appointment_time = p_appointment_time,
      admin_message = p_admin_message
  WHERE id = p_appointment_id;
END ;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-10 17:03:52
