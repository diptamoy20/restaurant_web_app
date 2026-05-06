import prisma from "../config/db.js";
import bcrypt from "bcryptjs";
import genToken from "../utils/token.js";
import { sendOtpMail } from "../utils/mail.js";

export const signUp = async (req, res) => {
  try {
    const { fullName, email, password, mobile, role } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(400).json({ message: "User Already exist." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "password must be at least 6 characters." });
    }
    if (mobile.length < 10) {
      return res.status(400).json({ message: "mobile no must be at least 10 digits." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { fullName, email, role, mobile, password: hashedPassword },
    });

    const token = await genToken(user.id);
    res.cookie("token", token, {
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
    });

    const { password: _, ...safeUser } = user;
    return res.status(201).json(safeUser);
  } catch (error) {
    return res.status(500).json({ message: `sign up error ${error.message}` });
  }
};

export const signIn = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "User does not exist." });
    }
    if (!user.password) {
      return res.status(400).json({ message: "Please sign in with Google." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "incorrect Password" });
    }

    const token = await genToken(user.id);
    res.cookie("token", token, {
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
    });

    const { password: _, ...safeUser } = user;
    return res.status(200).json(safeUser);
  } catch (error) {
    return res.status(500).json({ message: `sign In error ${error.message}` });
  }
};

export const signOut = async (req, res) => {
  try {
    res.clearCookie("token");
    return res.status(200).json({ message: "log out successfully" });
  } catch (error) {
    return res.status(500).json({ message: `sign out error ${error.message}` });
  }
};

export const sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(400).json({ message: "User does not exist." });
    }

    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    await prisma.user.update({
      where: { email },
      data: {
        resetOtp: otp,
        otpExpires: new Date(Date.now() + 5 * 60 * 1000),
        isOtpVerified: false,
      },
    });

    await sendOtpMail(email, otp);
    return res.status(200).json({ message: "otp sent successfully" });
  } catch (error) {
    return res.status(500).json({ message: `send otp error ${error.message}` });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.resetOtp !== otp || user.otpExpires < new Date()) {
      return res.status(400).json({ message: "invalid/expired otp" });
    }

    await prisma.user.update({
      where: { email },
      data: { isOtpVerified: true, resetOtp: null, otpExpires: null },
    });

    return res.status(200).json({ message: "otp verify successfully" });
  } catch (error) {
    return res.status(500).json({ message: `verify otp error ${error.message}` });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isOtpVerified) {
      return res.status(400).json({ message: "otp verification required" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { email },
      data: { password: hashedPassword, isOtpVerified: false },
    });

    return res.status(200).json({ message: "password reset successfully" });
  } catch (error) {
    return res.status(500).json({ message: `reset password error ${error.message}` });
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { fullName, email, mobile, role } = req.body;

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: { fullName, email, mobile, role },
      });
    }

    const token = await genToken(user.id);
    res.cookie("token", token, {
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
    });

    const { password: _, ...safeUser } = user;
    return res.status(200).json(safeUser);
  } catch (error) {
    return res.status(500).json({ message: `googleAuth error ${error.message}` });
  }
};
