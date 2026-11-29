import dotenv from "dotenv";
import bcrypt from "bcrypt";
import { sequelize, User } from "../models/index.js";
dotenv.config();
try {
  await sequelize.authenticate();
  await sequelize.sync();
  const fullName=process.env.ADMIN_NAME, email=(process.env.ADMIN_EMAIL||"").toLowerCase(), password=process.env.ADMIN_PASSWORD;
  if(!fullName||!email||!password) throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in your .env file.");
  const existing=await User.findOne({where:{email}});
  if(existing){ console.log("Admin email already exists."); }
  else { await User.create({fullName,email,password:await bcrypt.hash(password,12),role:"admin",status:"active"}); console.log("Admin account created:",email); }
} catch(e){ console.error("Admin creation failed:",e.message); process.exitCode=1; }
finally { await sequelize.close(); }
