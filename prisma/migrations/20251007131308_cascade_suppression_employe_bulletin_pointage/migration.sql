-- DropForeignKey
ALTER TABLE `Bulletin` DROP FOREIGN KEY `Bulletin_employeId_fkey`;

-- DropForeignKey
ALTER TABLE `Pointage` DROP FOREIGN KEY `Pointage_employeId_fkey`;

-- DropIndex
DROP INDEX `Bulletin_employeId_fkey` ON `Bulletin`;

-- DropIndex
DROP INDEX `Pointage_employeId_fkey` ON `Pointage`;

-- AddForeignKey
ALTER TABLE `Bulletin` ADD CONSTRAINT `Bulletin_employeId_fkey` FOREIGN KEY (`employeId`) REFERENCES `Employe`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pointage` ADD CONSTRAINT `Pointage_employeId_fkey` FOREIGN KEY (`employeId`) REFERENCES `Employe`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
