import { sequelize } from "./models/db.js";
import "./models/index.js";

try {
  await sequelize.authenticate();
  console.log("\u2705 Connected to MySQL database!");

  // Safe initial migration: create missing tables without dropping existing data.
  await sequelize.sync();
  console.log("\u2705 Database tables are ready!");
} catch (error) {
  console.error("\u274c Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
