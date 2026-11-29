import { sequelize } from "../models/db.js";
import { QueryTypes } from "sequelize";

async function createOwners() {
    const transaction = await sequelize.transaction();

    try {
        console.log("Starting Owner migration...");

        // 1. Create owners table
        await sequelize.query(`
            CREATE TABLE IF NOT EXISTS owners (
                id INT AUTO_INCREMENT PRIMARY KEY,
                ownerName VARCHAR(100) NOT NULL,
                contactNumber VARCHAR(30) NOT NULL,
                email VARCHAR(100) NULL,
                address TEXT NULL,
                createdAt DATETIME NOT NULL,
                updatedAt DATETIME NOT NULL
            )
        `, { transaction });

        console.log("Owners table is ready.");

        // 2. Check if ownerId exists in patients
        const columns = await sequelize.query(
            "SHOW COLUMNS FROM patients LIKE 'ownerId'",
            {
                type: QueryTypes.SELECT,
                transaction
            }
        );

        // 3. Add ownerId if it does not exist
        if (columns.length === 0) {
            await sequelize.query(`
                ALTER TABLE patients
                ADD COLUMN ownerId INT NULL
            `, { transaction });

            console.log("ownerId column added.");
        }

        // 4. Get existing patient owners
        const patients = await sequelize.query(`
            SELECT DISTINCT ownerName, contactNumber
            FROM patients
            WHERE ownerName IS NOT NULL
            AND contactNumber IS NOT NULL
        `, {
            type: QueryTypes.SELECT,
            transaction
        });

        // 5. Insert owners without creating duplicates
        for (const patient of patients) {
            const owners = await sequelize.query(`
                SELECT id FROM owners
                WHERE ownerName = :ownerName
                AND contactNumber = :contactNumber
                LIMIT 1
            `, {
                replacements: {
                    ownerName: patient.ownerName,
                    contactNumber: patient.contactNumber
                },
                type: QueryTypes.SELECT,
                transaction
            });

            if (owners.length === 0) {
                await sequelize.query(`
                    INSERT INTO owners
                    (ownerName, contactNumber, createdAt, updatedAt)
                    VALUES (:ownerName, :contactNumber, NOW(), NOW())
                `, {
                    replacements: {
                        ownerName: patient.ownerName,
                        contactNumber: patient.contactNumber
                    },
                    transaction
                });
            }
        }

        // 6. Connect patients to their owners
        await sequelize.query(`
            UPDATE patients p
            INNER JOIN owners o
                ON p.ownerName = o.ownerName
                AND p.contactNumber = o.contactNumber
            SET p.ownerId = o.id
            WHERE p.ownerId IS NULL
        `, { transaction });

        await transaction.commit();

        console.log("Owner migration completed successfully!");

    } catch (error) {
        await transaction.rollback();
        console.error("Owner migration error:", error);
        process.exitCode = 1;
    } finally {
        await sequelize.close();
    }
}

createOwners();