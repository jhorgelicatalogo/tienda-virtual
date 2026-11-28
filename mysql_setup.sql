-- ============================================================================
-- JHORGELI - Script MySQL para pruebas locales con XAMPP (phpMyAdmin)
-- Tablas en español: usuarios_admin, categorias, productos, reservas, historial_ventas
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `jhorgeli_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `jhorgeli_db`;

-- 1. Tabla de usuarios administradores
CREATE TABLE IF NOT EXISTS `usuarios_admin` (
  `id` CHAR(36) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL DEFAULT 'Administrador JHORGELI',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `usuarios_admin` (`id`, `email`, `password`, `full_name`)
VALUES (UUID(), 'admin@jhorgeli.com', 'jhorgeli2026', 'Jhorgeli Admin')
ON DUPLICATE KEY UPDATE `email` = VALUES(`email`);

-- 2. Tabla de categorías
CREATE TABLE IF NOT EXISTS `categorias` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(100) NOT NULL UNIQUE,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla de productos
CREATE TABLE IF NOT EXISTS `productos` (
  `id` CHAR(36) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `description` TEXT NOT NULL,
  `category_id` CHAR(36) NULL,
  `image_url` TEXT NULL,
  `image_path` VARCHAR(255) NULL,
  `cost_price` DECIMAL(10, 2) NULL DEFAULT NULL,
  `retail_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `wholesale_price` DECIMAL(10, 2) NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `sold_count` INT NOT NULL DEFAULT 0,
  `status` ENUM('Disponible', 'Reservado', 'Vendido') NOT NULL DEFAULT 'Disponible',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_productos_category_id` (`category_id`),
  INDEX `idx_productos_status` (`status`),
  INDEX `idx_productos_created_at` (`created_at`),
  CONSTRAINT `fk_productos_categoria`
    FOREIGN KEY (`category_id`) REFERENCES `categorias` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabla de reservas (sin límite de días)
CREATE TABLE IF NOT EXISTS `reservas` (
  `id` CHAR(36) NOT NULL,
  `product_id` CHAR(36) NULL,
  `product_name` VARCHAR(180) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_phone` VARCHAR(40) NOT NULL DEFAULT '',
  `quantity` INT NOT NULL DEFAULT 1,
  `agreed_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deposit_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('Activa', 'Completada', 'Cancelada') NOT NULL DEFAULT 'Activa',
  `notes` TEXT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_reservas_status` (`status`),
  CONSTRAINT `fk_reservas_producto`
    FOREIGN KEY (`product_id`) REFERENCES `productos` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabla de historial de ventas y contabilidad
CREATE TABLE IF NOT EXISTS `historial_ventas` (
  `id` CHAR(36) NOT NULL,
  `product_id` CHAR(36) NULL,
  `reservation_id` CHAR(36) NULL,
  `product_name` VARCHAR(180) NOT NULL,
  `customer_name` VARCHAR(150) NOT NULL DEFAULT 'Venta directa',
  `quantity` INT NOT NULL DEFAULT 1,
  `cost_price` DECIMAL(10, 2) NULL DEFAULT NULL,
  `list_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `sale_price` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `discount_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `deposit_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `net_profit` DECIMAL(10, 2) NULL DEFAULT NULL,
  `included_in_dashboard` TINYINT(1) NOT NULL DEFAULT 1,
  `notes` TEXT NOT NULL,
  `sold_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_historial_sold_at` (`sold_at`),
  INDEX `idx_historial_included` (`included_in_dashboard`),
  CONSTRAINT `fk_historial_producto`
    FOREIGN KEY (`product_id`) REFERENCES `productos` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_historial_reserva`
    FOREIGN KEY (`reservation_id`) REFERENCES `reservas` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Triggers para sincronizar estado cuando el stock llega a 0 o se repone
DROP TRIGGER IF EXISTS `trg_productos_before_insert`;
DELIMITER $$
CREATE TRIGGER `trg_productos_before_insert`
BEFORE INSERT ON `productos`
FOR EACH ROW
BEGIN
  IF NEW.stock <= 0 THEN
    SET NEW.stock = 0;
    SET NEW.status = 'Vendido';
  END IF;
END$$
DELIMITER ;

DROP TRIGGER IF EXISTS `trg_productos_before_update`;
DELIMITER $$
CREATE TRIGGER `trg_productos_before_update`
BEFORE UPDATE ON `productos`
FOR EACH ROW
BEGIN
  IF NEW.stock <= 0 THEN
    SET NEW.stock = 0;
    IF OLD.stock > 0 THEN
      SET NEW.status = 'Vendido';
    END IF;
  ELSEIF OLD.stock = 0 AND NEW.stock > 0 AND NEW.status = 'Vendido' THEN
    SET NEW.status = 'Disponible';
  END IF;
END$$
DELIMITER ;

-- 7. Categorías iniciales sugeridas
INSERT INTO `categorias` (`id`, `name`, `slug`, `sort_order`) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Labiales', 'labiales', 1),
  ('11111111-1111-4111-8111-111111111102', 'Rostro', 'rostro', 2),
  ('11111111-1111-4111-8111-111111111103', 'Ojos', 'ojos', 3),
  ('11111111-1111-4111-8111-111111111104', 'Skincare', 'skincare', 4),
  ('11111111-1111-4111-8111-111111111105', 'Accesorios', 'accesorios', 5)
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);

-- 8. Productos de prueba inicial
INSERT INTO `productos` (
  `id`, `name`, `description`, `category_id`, `image_url`, `image_path`,
  `cost_price`, `retail_price`, `wholesale_price`, `stock`, `sold_count`, `status`
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'Labial Velvet Rose Matte',
    'Acabado aterciopelado de larga duración enriquecido con vitamina E. Tono rosa empolvado elegante.',
    '11111111-1111-4111-8111-111111111101',
    'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80',
    NULL,
    28.00, 55.00, 42.00, 12, 8, 'Disponible'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'Sérum Iluminador Niacinamida 10%',
    'Fórmula ligera hidratante que unifica el tono, minimiza poros y aporta un glow saludable.',
    '11111111-1111-4111-8111-111111111104',
    'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80',
    NULL,
    52.00, 95.00, 78.00, 6, 5, 'Disponible'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'Rubor Líquido Silk Blush',
    'Rubor líquido de alta pigmentación y fácil difuminado para un acabado natural y luminoso.',
    '11111111-1111-4111-8111-111111111102',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80',
    NULL,
    35.00, 68.00, NULL, 2, 11, 'Reservado'
  )
ON DUPLICATE KEY UPDATE `name` = VALUES(`name`);
