-- CreateTable
CREATE TABLE `Bulletin` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `employeId` INTEGER NOT NULL,
    `cyclePaieId` INTEGER NOT NULL,
    `brut` DOUBLE NOT NULL,
    `deductions` DOUBLE NOT NULL,
    `net` DOUBLE NOT NULL,
    `statut` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Bulletin` ADD CONSTRAINT `Bulletin_employeId_fkey` FOREIGN KEY (`employeId`) REFERENCES `Employe`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Bulletin` ADD CONSTRAINT `Bulletin_cyclePaieId_fkey` FOREIGN KEY (`cyclePaieId`) REFERENCES `CyclePaie`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
