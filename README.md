# PasswordHub - Password Security Hub

เว็บไซต์ให้ความรู้เรื่อง Password Security พร้อมระบบ Login/Register, Password Manager (Vault) ที่เข้ารหัสจริง และ Multi-Factor Authentication (MFA)

---

## สารบัญ

- [คุณสมบัติหลัก](#คุณสมบัติหลัก)
- [ความต้องการของระบบ](#ความต้องการของระบบ)
- [วิธีเปิดใช้งานเว็บไซต์](#วิธีเปิดใช้งานเว็บไซต์)
- [วิธีใช้งานเว็บไซต์](#วิธีใช้งานเว็บไซต์)
  - [หน้าแรก (Home)](#1-หน้าแรก-home)
  - [สมัครสมาชิก (Register)](#2-สมัครสมาชิก-register)
  - [เข้าสู่ระบบ (Login)](#3-เข้าสู่ระบบ-login)
  - [หน้า Profile และตั้งค่า MFA](#4-หน้า-profile-และตั้งค่า-mfa)
  - [Password Generator](#5-password-generator)
  - [Password Strength Checker](#6-password-strength-checker)
  - [Password Manager (Vault)](#7-password-manager-vault)
- [บัญชีทดสอบ](#บัญชีทดสอบ)
- [โครงสร้างไฟล์](#โครงสร้างไฟล์)
- [API Endpoints](#api-endpoints)
- [Troubleshooting](#troubleshooting)
- [ผู้จัดทำ](#ผู้จัดทำ)

---

## คุณสมบัติหลัก

- **ให้ความรู้เรื่อง Password** - เรียนรู้เกี่ยวกับประเภทของรหัสผ่าน, วิธีตั้งรหัสที่ดี, การโจมตีที่เกี่ยวข้อง
- **Password Generator** - สร้างรหัสผ่านแบบสุ่มด้วย CSPRNG พร้อมคำนวณ Entropy
- **Password Strength Checker** - ตรวจสอบความแข็งแรงของรหัสผ่านแบบเรียลไทม์
- **ระบบ Auth** - Register / Login / Logout ด้วย bcrypt password hashing
- **MFA** - TOTP (Google Authenticator compatible) พร้อม QR Code
- **Password Manager Vault** - เก็บรหัสผ่าน เข้ารหัส AES-256-GCM บน server
- **Session** - httpOnly cookie ป้องกัน XSS

---

## ความต้องการของระบบ

| รายการ | เวอร์ชันขั้นต่ำ |
|--------|----------------|
| Node.js | 18 ขึ้นไป |
| npm | มาพร้อมกับ Node.js |
| เบราว์เซอร์ | Chrome, Firefox, Edge (เวอร์ชันล่าสุด) |

---

## วิธีเปิดใช้งานเว็บไซต์

### ขั้นตอนที่ 1: ติดตั้ง Node.js

ดาวน์โหลดและติดตั้ง Node.js จาก https://nodejs.org (เลือกเวอร์ชัน LTS)

ตรวจสอบว่าติดตั้งสำเร็จโดยเปิด Terminal/Command Prompt แล้วพิมพ์:

```bash
node -v
npm -v
```

![ตรวจสอบเวอร์ชัน Node.js](screenshots/01-check-node-version.png)

### ขั้นตอนที่ 2: เปิด Terminal ที่โฟลเดอร์โปรเจกต์

เปิด Terminal (Command Prompt / PowerShell / Git Bash) แล้ว `cd` ไปยังโฟลเดอร์โปรเจกต์:

```bash
cd path/to/Password
```

หรือคลิกขวาที่โฟลเดอร์แล้วเลือก "Open in Terminal"

![เปิด Terminal ที่โฟลเดอร์โปรเจกต์](screenshots/02-open-terminal.png)

### ขั้นตอนที่ 3: ติดตั้ง Dependencies

```bash
npm install
```

คำสั่งนี้จะติดตั้ง package ที่จำเป็นทั้งหมด (Express, bcryptjs, otplib, qrcode ฯลฯ)

![ติดตั้ง Dependencies](screenshots/03-npm-install.png)

### ขั้นตอนที่ 4: เริ่มต้น Server

```bash
npm start
```

เมื่อ server เริ่มทำงานสำเร็จ จะแสดงข้อความดังนี้:

```
╔══════════════════════════════════════════════════════╗
║       PasswordHub Server — Ready                     ║
╠══════════════════════════════════════════════════════╣
║  URL:  http://localhost:3000                          ║
║  DB:   database.json                                  ║
║  Demo: admin / @uKiT68004235                         ║
╚══════════════════════════════════════════════════════╝
```

![Server เริ่มทำงาน](screenshots/04-server-started.png)

### ขั้นตอนที่ 5: เปิดเบราว์เซอร์

เปิดเบราว์เซอร์แล้วไปที่:

```
http://localhost:3000
```

![เปิดเว็บไซต์ในเบราว์เซอร์](screenshots/05-open-browser.png)

---

## วิธีใช้งานเว็บไซต์

### 1. หน้าแรก (Home)

หน้าแรกแสดงเนื้อหาเกี่ยวกับ Password Security โดยมีเมนูด้านบนสำหรับเข้าถึงส่วนต่าง ๆ:

- **Password คืออะไร** - ความหมายและความสำคัญของรหัสผ่าน
- **ประเภท** - ประเภทของรหัสผ่าน (Weak, Strong, Passphrase)
- **ตั้งรหัสที่ดี** - หลักการตั้ง Password ที่ปลอดภัย
- **การโจมตี** - รูปแบบการโจมตีรหัสผ่าน 8 ประเภท
- **Secure Password** - สร้างรหัสผ่านและตรวจสอบความแข็งแรง
- **MFA** - เรียนรู้เรื่อง Multi-Factor Authentication
- **Password Manager** - เก็บรหัสผ่านอย่างปลอดภัย

สามารถเลื่อนหน้าลงหรือคลิกเมนูเพื่อไปยังหัวข้อที่ต้องการ

![หน้าแรก PasswordHub](screenshots/06-homepage.png)

![เนื้อหา Password คืออะไร](screenshots/07-about-section.png)

![การโจมตีที่เกี่ยวข้อง](screenshots/08-attacks-section.png)

---

### 2. สมัครสมาชิก (Register)

1. คลิกปุ่ม **Register** ที่มุมขวาบนของ Navbar

   ![ปุ่ม Register บน Navbar](screenshots/09-register-button.png)

2. กรอกข้อมูลในฟอร์มสมัครสมาชิก:
   - **Username** - ชื่อผู้ใช้ (อย่างน้อย 3 ตัวอักษร)
   - **Email** - อีเมล
   - **Password** - รหัสผ่าน (อย่างน้อย 8 ตัวอักษร) ระบบจะแสดงแถบความแข็งแรงขณะพิมพ์
   - **Confirm Password** - ยืนยันรหัสผ่านอีกครั้ง
   - ติ๊กยอมรับเงื่อนไขการใช้งาน

   ![ฟอร์มสมัครสมาชิก](screenshots/10-register-form.png)

3. คลิก **Create Account** เมื่อสมัครสำเร็จ ระบบจะล็อกอินอัตโนมัติและเปลี่ยนไปหน้า Profile

   ![สมัครสมาชิกสำเร็จ](screenshots/11-register-success.png)

---

### 3. เข้าสู่ระบบ (Login)

1. คลิกปุ่ม **Login** ที่มุมขวาบนของ Navbar

   ![ปุ่ม Login บน Navbar](screenshots/12-login-button.png)

2. กรอก **Username** และ **Password** แล้วคลิก **Sign In**

   ![ฟอร์ม Login](screenshots/13-login-form.png)

3. หากบัญชีเปิดใช้ MFA ระบบจะขอรหัส 6 หลักจาก Authenticator App

   ![หน้ายืนยัน MFA](screenshots/14-mfa-verify.png)

4. เมื่อล็อกอินสำเร็จ ระบบจะกลับไปหน้าแรก โดยมุมขวาบนจะแสดงชื่อผู้ใช้แทนปุ่ม Login/Register

   ![ล็อกอินสำเร็จ - แสดง Profile Menu](screenshots/15-logged-in-navbar.png)

---

### 4. หน้า Profile และตั้งค่า MFA

1. คลิกชื่อผู้ใช้ที่มุมขวาบน แล้วเลือก **Profile**

   ![เข้าหน้า Profile](screenshots/16-profile-menu.png)

2. หน้า Profile แสดงข้อมูลบัญชี (Username, Email, วันที่สมัคร, สถานะ MFA)

   ![หน้า Profile](screenshots/17-profile-page.png)

#### เปิดใช้ MFA (Multi-Factor Authentication)

3. คลิกปุ่ม **เปิดใช้ MFA** ในส่วน Multi-Factor Authentication

   ![ปุ่มเปิด MFA](screenshots/18-enable-mfa-button.png)

4. ระบบจะแสดง QR Code และ Secret Key:
   - เปิดแอป **Google Authenticator** (หรือ Authenticator อื่น) บนมือถือ
   - สแกน QR Code หรือกรอก Secret Key ด้วยตัวเอง

   ![QR Code สำหรับ MFA](screenshots/19-mfa-qr-code.png)

5. กรอกรหัส 6 หลักจากแอป Authenticator แล้วคลิก **ยืนยันเปิดใช้ MFA**

   ![ยืนยันรหัส MFA](screenshots/20-mfa-confirm.png)

6. เมื่อเปิดใช้สำเร็จ สถานะ MFA จะเปลี่ยนเป็น "เปิดใช้งาน"

   ![MFA เปิดใช้งานสำเร็จ](screenshots/21-mfa-enabled.png)

---

### 5. Password Generator

1. เลื่อนลงไปที่ส่วน **Password Generator** หรือคลิกเมนู **Secure Password > สร้าง Password**

   ![ส่วน Password Generator](screenshots/22-generator-section.png)

2. ตั้งค่าตามต้องการ:
   - **ความยาว** - ปรับ slider (6-64 ตัวอักษร)
   - **ตัวพิมพ์ใหญ่ (A-Z)** - เลือก/ไม่เลือก
   - **ตัวพิมพ์เล็ก (a-z)** - เลือก/ไม่เลือก
   - **ตัวเลข (0-9)** - เลือก/ไม่เลือก
   - **อักขระพิเศษ (!@#$)** - เลือก/ไม่เลือก
   - **ตัดตัวที่คล้ายกัน (1lI0O)** - ลดความสับสน
   - **ห้ามตัวอักษรซ้ำติดกัน**

3. คลิกปุ่ม **Generate** เพื่อสร้างรหัสผ่าน

   ![สร้างรหัสผ่าน](screenshots/23-generate-password.png)

4. ระบบจะแสดงรหัสผ่านที่สร้าง พร้อมค่า **Entropy** (bits) และ **เวลาที่ใช้เดา**

5. คลิก **Copy** เพื่อคัดลอก หรือ **Save to Vault** เพื่อบันทึกลง Password Manager

   ![ผลลัพธ์รหัสผ่านที่สร้าง](screenshots/24-generated-result.png)

---

### 6. Password Strength Checker

1. เลื่อนลงไปที่ส่วน **Password Strength Checker** หรือคลิกเมนู **Secure Password > ตรวจความแข็งแรง**

2. พิมพ์รหัสผ่านที่ต้องการตรวจสอบในช่องกรอก

3. ระบบจะประเมินความแข็งแรงแบบเรียลไทม์ โดยแสดง:
   - **แถบสี** - แดง (Weak) / เหลือง (Medium) / เขียว (Strong)
   - **เกณฑ์ที่ผ่าน** - ความยาว, ตัวพิมพ์ใหญ่, ตัวพิมพ์เล็ก, ตัวเลข, อักขระพิเศษ

   ![ตรวจสอบความแข็งแรง - รหัสอ่อนแอ](screenshots/25-checker-weak.png)

   ![ตรวจสอบความแข็งแรง - รหัสแข็งแรง](screenshots/26-checker-strong.png)

---

### 7. Password Manager (Vault)

> **หมายเหตุ:** ต้องเข้าสู่ระบบก่อนจึงจะใช้งาน Vault ได้

1. เลื่อนลงไปที่ส่วน **Password Manager (Vault)** หรือคลิกเมนู **Password Manager**

2. คลิกปุ่ม **เปิด Vault** เพื่อเข้าใช้งาน

   ![หน้า Vault (ล็อคอยู่)](screenshots/27-vault-locked.png)

3. เมื่อ Vault เปิดแล้ว สามารถเพิ่มรายการได้โดยกรอก:
   - **ชื่อเว็บไซต์ / บริการ**
   - **Username / Email**
   - **Password**

   ![เพิ่มรายการใน Vault](screenshots/28-vault-add-entry.png)

4. คลิก **บันทึก** เพื่อเก็บรหัสผ่าน (ข้อมูลจะถูกเข้ารหัส AES-256-GCM บน server)

5. คลิก **ใช้รหัสจาก Generator** เพื่อนำรหัสผ่านที่สร้างจาก Generator มาใช้อัตโนมัติ

   ![รายการใน Vault](screenshots/29-vault-entries.png)

6. แต่ละรายการสามารถ:
   - **ดูรหัสผ่าน** - คลิกไอคอนตา
   - **คัดลอก** - คลิกปุ่ม Copy
   - **แก้ไข** - คลิกปุ่ม Edit
   - **ลบ** - คลิกปุ่ม Delete

7. ใช้ช่อง **ค้นหา** เพื่อหาเว็บไซต์ที่ต้องการ

   ![ค้นหาใน Vault](screenshots/30-vault-search.png)

8. คลิก **Lock** เพื่อล็อค Vault เมื่อใช้งานเสร็จ

---

## บัญชีทดสอบ

ระบบมีบัญชี demo สำหรับทดสอบ:

| รายการ | ค่า |
|--------|-----|
| Username | `admin` |
| Password | `@uKiT68004235` |

---

## โครงสร้างไฟล์

```
Password/
├── server.js              ← Express server + API endpoints
├── db.js                  ← File-based JSON database
├── crypto-utils.js        ← AES-256-GCM + TOTP helpers
├── package.json
├── database.json          ← DB file (สร้างอัตโนมัติ)
├── .app-secret            ← App encryption key (สร้างอัตโนมัติ)
│
├── index.html             ← หน้าแรก + Vault UI
├── login_new.html         ← หน้า Login
├── register.html          ← หน้า Register
├── profile_new.html       ← หน้า Profile + MFA Setup
│
├── auth.js                ← Frontend API client
├── script.js              ← Main frontend logic (vault, generator, UI)
├── style.css              ← สไตล์หน้าหลัก
├── auth_new.css           ← สไตล์หน้า Auth
└── screenshots/           ← รูปภาพประกอบ README
```

---

## API Endpoints

### Auth

| Method | Path                    | Description              |
|--------|-------------------------|--------------------------|
| POST   | `/api/auth/register`    | สมัครสมาชิก              |
| POST   | `/api/auth/login`       | เข้าสู่ระบบ              |
| POST   | `/api/auth/mfa-verify`  | ยืนยัน TOTP              |
| POST   | `/api/auth/logout`      | ออกจากระบบ               |
| GET    | `/api/auth/me`          | ดูข้อมูล user ปัจจุบัน   |

### MFA

| Method | Path                | Description                 |
|--------|---------------------|-----------------------------|
| POST   | `/api/mfa/setup`    | สร้าง secret + QR code      |
| POST   | `/api/mfa/confirm`  | ยืนยันเปิด MFA              |
| POST   | `/api/mfa/disable`  | ปิด MFA                     |

### Vault (ต้อง login)

| Method | Path              | Description              |
|--------|-------------------|--------------------------|
| GET    | `/api/vault`      | ดึงรายการทั้งหมด         |
| POST   | `/api/vault`      | เพิ่มรายการใหม่          |
| PUT    | `/api/vault/:id`  | แก้ไขรายการ              |
| DELETE | `/api/vault/:id`  | ลบรายการ                 |

---

## Troubleshooting

**Port 3000 ถูกใช้งานแล้ว?**
```bash
PORT=3001 npm start
```

**อยากรีเซ็ตข้อมูลทั้งหมด?**

ลบ `database.json` และ `.app-secret` แล้วรันใหม่

**การย้ายไปเครื่องอื่น**

1. Copy โฟลเดอร์ทั้งหมด (ยกเว้น `node_modules/`)
2. ติดตั้ง Node.js บนเครื่องใหม่
3. `npm install`
4. `npm start`

ข้อมูลผู้ใช้ทั้งหมดอยู่ใน `database.json` ถ้า copy ไฟล์นี้ไปด้วย ข้อมูลจะยังอยู่ครบ

---

## Security

- **Password**: bcrypt hash (cost 10) ไม่เก็บ plaintext
- **Vault passwords**: AES-256-GCM เข้ารหัสด้วย app secret (สร้างสุ่มครั้งแรก เก็บใน `.app-secret`)
- **Session**: httpOnly cookie, sameSite=lax, 24h expiry
- **Static files**: `database.json`, `.app-secret`, `server.js` ถูกบล็อกไม่ให้ serve ออกไป

---

## ผู้จัดทำ

| รหัสนักศึกษา | ชื่อ-สกุล |
|-------------|----------|
| 68002526 | นายธนัชภูรินทร์ แก้วลี |
| 68004235 | นายอุกฤษฏ์ พึ่งหวาน |
| 68064633 | นายณัฐขจร สุวรรณ์ |
