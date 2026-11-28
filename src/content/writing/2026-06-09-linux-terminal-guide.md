---
title: Linux Terminal ကို စတင်လေ့လာသူများအတွက် အခြေခံ Guide
description: ဒီ Guide မှာ Linux Filesystem အခြေခံကနေ စပြီး Developer တစ်ယောက်
  နေ့စဉ်အသုံးများတဲ့ Commands တွေကို လွယ်ကူစွာ နားလည်နိုင်အောင် ရှင်းပြထားပါတယ်။
pubDate: 2026-06-09
draft: false
tags:
  - linux
  - terminal
  - developer essentials
  - dev ops
  - cloud ops
  - server management
lang: my
---
Software Engineer တစ်ယောက်အနေနဲ့ Linux Terminal ကို ကျွမ်းကျင်ထားဖို့က အရေးကြီးပါတယ်။ Backend Development, Cloud, Docker, Kubernetes, DevOps, Server Management စတဲ့ နယ်ပယ်တွေမှာ Terminal ကို နေ့စဉ်အသုံးပြုရပါတယ်။

ဒီ Guide မှာ Linux Filesystem အခြေခံကနေ စပြီး Developer တစ်ယောက် နေ့စဉ်အသုံးများတဲ့ Commands တွေကို အလုပ်အလိုက် အုပ်စုခွဲပြီး ရှင်းပြထားပါတယ်။ အုပ်စုတစ်ခုစီရဲ့ အဆုံးမှာ မှတ်ထားသင့်တဲ့ အချက်လေးတွေ ထည့်ထားပါတယ်။

---

## 1. Linux Filesystem အခြေခံ

Command တွေ မလေ့လာခင် Path တွေကို အရင်နားလည်ဖို့ လိုပါတယ်။ ဒီသင်္ကေတလေးတွေကို Command တိုင်းမှာ ပြန်တွေ့ရပါမယ်။

### .

လက်ရှိ ရောက်နေတဲ့ Folder ကို ကိုယ်စားပြုပါတယ်။

```bash
ls .
# လက်ရှိ Folder ထဲရှိ File နှင့် Directory များကို ပြခြင်း
```

### ..

Parent Folder (အပေါ်တစ်ဆင့် Folder) ကို ဆိုလိုပါတယ်။

```bash
cd ..
# လက်ရှိ Folder မှ Parent Folder သို့ ပြန်တက်ခြင်း
```

### ~

User ရဲ့ Home Directory ကို ကိုယ်စားပြုပါတယ်။

```bash
cd ~
# Home Directory သို့ ပြန်သွားခြင်း
```

ဥပမာ

```bash
/home/mink
```

### /

Linux Filesystem ရဲ့ Root Directory ဖြစ်ပါတယ်။

```bash
cd /
# Filesystem အစ Root Folder သို့ သွားခြင်း
```

### *

Wildcard Character ဖြစ်ပါတယ်။

```bash
*.log
# .log ဖြင့်ဆုံးသော File များအားလုံးကို Match လုပ်ခြင်း
```

> **မှတ်ထားရန်**
>
> - `/` နဲ့ စတဲ့ Path (ဥပမာ `/var/log`) က Absolute Path ဖြစ်ပြီး Root ကနေ စပါတယ်။ `/` မပါတဲ့ Path (ဥပမာ `src/app.js`) က Relative Path ဖြစ်ပြီး လက်ရှိ Folder ကနေ စပါတယ်။
> - `*` ကို Command မ Run ခင် Shell က File နာမည်တွေအဖြစ် ချဲ့ပေးတာပါ။ `rm *` လို Command မျိုးမှာ အထူးသတိထားပါ။

---

## 2. File နှင့် Directory Navigation

Terminal မှာ ကိုယ်ဘယ်နေရာ ရောက်နေလဲ သိဖို့နဲ့ Folder တွေကြား သွားလာဖို့ Command သုံးခုပါ။

### pwd

လက်ရှိ ဘယ်နေရာမှာ ရောက်နေသလဲ ကြည့်ရန်။

```bash
pwd
# လက်ရှိ Folder Path ကို ပြခြင်း
```

Output

```bash
/home/developer/project
```

### ls

Folder ထဲရှိ File များကို ကြည့်ရန်။

```bash
ls
# File နှင့် Folder များကို စာရင်းပြခြင်း
```

```bash
ls -l
# Permission, Owner, Size စသည်တို့ကို အသေးစိတ်ပြခြင်း
```

```bash
ls -la
# Hidden File များပါ ပြသခြင်း
```

### cd

Folder ပြောင်းရန်။

```bash
cd src
# src Folder ထဲသို့ ဝင်ခြင်း
```

```bash
cd ../src
# Parent Folder တက်ပြီး src Folder ထဲသို့ ဝင်ခြင်း
```

```bash
cd ~
# Home Directory သို့ သွားခြင်း
```

> **မှတ်ထားရန်**
>
> - `cd` ကို ဘာမှမထည့်ဘဲ Run ရင်လည်း Home Directory ကို ပြန်ရောက်ပါတယ်။ `cd -` က ခုနက ရှိခဲ့တဲ့ Folder ကို ပြန်သွားပေးပါတယ်။
> - `.` နဲ့ စတဲ့ File (ဥပမာ `.env`, `.gitignore`) တွေက Hidden File ဖြစ်လို့ `ls` မှာ မပေါ်ပါဘူး။ `ls -a` နဲ့ ကြည့်ပါ။
> - Tab Key နှိပ်ရင် File နဲ့ Folder နာမည်တွေကို Auto-complete လုပ်ပေးလို့ စာလုံးပေါင်းမှားတာ နည်းသွားပါမယ်။

---

## 3. File Management

File နဲ့ Folder တွေကို ဖန်တီး၊ Copy ကူး၊ ရွှေ့၊ ဖျက်တဲ့ Command များ။

### mkdir

Folder အသစ် ဖန်တီးရန်။

```bash
mkdir project
# project Folder အသစ် ဖန်တီးခြင်း
```

```bash
mkdir -p app/v1/controllers
# Nested Folder Structure ကို တစ်ခါတည်း ဖန်တီးခြင်း
```

### touch

File အသစ် ဖန်တီးရန်။

```bash
touch index.js
# index.js File အသစ် ဖန်တီးခြင်း
```

### cp

File သို့မဟုတ် Folder Copy ကူးရန်။

```bash
cp app.js app-backup.js
# File Copy ကူးခြင်း
```

```bash
cp -R templates config
# Folder တစ်ခုလုံး Copy ကူးခြင်း
```

### mv

Rename သို့မဟုတ် Move လုပ်ရန်။

```bash
mv old.txt new.txt
# File Name ပြောင်းခြင်း
```

```bash
mv app.js src/
# File ကို Folder အသစ်သို့ ရွှေ့ခြင်း
```

### rm

File သို့မဟုတ် Folder ဖျက်ရန်။

```bash
rm file.txt
# File ဖျက်ခြင်း
```

```bash
rm -r uploads
# Folder နှင့် အတွင်းရှိ File များအား ဖျက်ခြင်း
```

```bash
rm -ri uploads
# ဖျက်မည့် File များကို Confirm မေးပြီး ဖျက်ခြင်း
```

> **မှတ်ထားရန်**
>
> - Terminal ကနေ ဖျက်လိုက်တဲ့ File တွေက Trash (Recycle Bin) ထဲ မရောက်ဘဲ ချက်ချင်း ပျောက်သွားပါတယ်။ `rm -r` မ Run ခင် Path ကို နှစ်ခါ စစ်ပါ။
> - `cp` နဲ့ `mv` က သွားမယ့်နေရာမှာ နာမည်တူ File ရှိနေရင် မမေးဘဲ Overwrite လုပ်ပါတယ်။ `-i` ထည့်ရင် အရင် Confirm မေးပါမယ်။

---

## 4. File Content ကြည့်ခြင်း

File ကို Editor နဲ့ မဖွင့်ဘဲ Terminal ထဲမှာပဲ ဖတ်တဲ့ နည်းလမ်းများ။

### cat

File တစ်ခုလုံးကို ကြည့်ရန်။

```bash
cat package.json
# package.json File အကြောင်းအရာအားလုံးကို ပြခြင်း
```

### less

File အကြီးများကို Page အလိုက် ဖတ်ရန်။

```bash
less server.log
# Log File များကို အဆင်ပြေစွာ ဖတ်ရှုခြင်း
```

```bash
q
# less မှ ထွက်ခြင်း
```

### head

File ရဲ့ အစပိုင်းကို ကြည့်ရန်။

```bash
head package.json
# ပထမဆုံး Lines များကို ပြခြင်း
```

### tail

File ရဲ့ နောက်ဆုံးပိုင်းကို ကြည့်ရန်။

```bash
tail error.log
# နောက်ဆုံး Log များကို ကြည့်ခြင်း
```

```bash
tail -n 50 error.log
# နောက်ဆုံး Line 50 ကို ပြခြင်း
```

> **မှတ်ထားရန်**
>
> - File သေးရင် `cat`၊ File ကြီးရင် `less` ကို သုံးပါ။ `less` ထဲမှာ `/` နှိပ်ပြီး စာသားရှာလို့ ရပါတယ်။
> - `tail -f app.log` က File ထဲကို Log အသစ်ရောက်လာတိုင်း Live ပြပေးလို့ Server Debug လုပ်ရာမှာ အသုံးများပါတယ်။ `Ctrl + C` နဲ့ ထွက်ပါ။

---

## 5. Search လုပ်ခြင်း

`grep` က File ထဲက စာသားကို ရှာပြီး၊ `find` က File ကိုယ်တိုင်ကို နာမည်နဲ့ ရှာပါတယ်။

### grep

စာသားရှာရန်။

```bash
grep "TODO" app.js
# TODO ပါသော Line များကို ရှာခြင်း
```

```bash
grep -rn "TODO" ./src
# src Folder အတွင်း TODO များကို Recursive Search လုပ်ခြင်း
```

### find

File ရှာရန်။

```bash
find . -name "*.js"
# JavaScript File များကို ရှာခြင်း
```

```bash
find . -name ".env"
# .env File များကို ရှာခြင်း
```

> **မှတ်ထားရန်**
>
> - `grep -i` က စာလုံးအကြီးအသေး မခွဲဘဲ ရှာပေးပါတယ်။ `-n` က တွေ့တဲ့ Line Number ကိုပါ ပြပါတယ်။
> - `find` ရဲ့ Pattern မှာ `*` ပါရင် `"*.js"` လို Quote ထဲ ထည့်ပါ။ မထည့်ရင် `find` မ Run ခင် Shell က အရင် ချဲ့လိုက်ပါလိမ့်မယ်။

---

## 6. Text Processing

Log, CSV, Config File တွေထဲက Data ကို ပြင်ဖို့နဲ့ ထုတ်ယူဖို့ Tool များ။

### sed

Text Replace လုပ်ရန်။

```bash
sed 's/localhost/production.db/g' config.env
# localhost ကို production.db ဖြင့် အစားထိုးခြင်း
```

### awk

Column Data များ ထုတ်ယူရန်။

```bash
awk '{print $1}' access.log
# ပထမ Column ကို ထုတ်ယူခြင်း
```

```bash
awk '{print $1, $4}' access.log
# Column 1 နှင့် 4 ကို ထုတ်ယူခြင်း
```

### cut

CSV Data များ ခွဲထုတ်ရန်။

```bash
cut -d ',' -f 1,3 users.csv
# Column 1 နှင့် 3 ကို ထုတ်ယူခြင်း
```

> **မှတ်ထားရန်**
>
> - `sed` က ရလဒ်ကို Screen ပေါ်မှာပဲ ပြပြီး File ကို မပြင်ပါဘူး။ File ကို တိုက်ရိုက်ပြင်ချင်ရင် `sed -i` ကို သုံးပါ။ မသုံးခင် Backup အရင်ယူပါ။
> - Command တွေကို `|` (Pipe) နဲ့ ဆက်ပြီး သုံးနိုင်ပါတယ်။ `awk '{print $1}' access.log | sort | uniq -c` က IP Address တစ်ခုစီ ဘယ်နှစ်ကြိမ် ဝင်လာလဲ ရေတွက်ပေးပါတယ်။

---

## 7. Process Management

Run နေတဲ့ Program (Process) တွေကို ကြည့်ဖို့နဲ့ ရပ်ဖို့ Command များ။

### ps

Running Process များကို ကြည့်ရန်။

```bash
ps aux
# System ပေါ်ရှိ Running Process အားလုံးကို ကြည့်ခြင်း
```

```bash
ps aux | grep node
# Node.js Process များကို ရှာခြင်း
```

### htop

System Resource Usage ကို ကြည့်ရန်။

```bash
htop
# CPU, RAM, Process Usage ကို Real-time ကြည့်ခြင်း
```

### kill

Process ကို ပိတ်ရန်။

```bash
kill 1234
# PID 1234 Process ကို Stop လုပ်ခြင်း
```

```bash
kill -9 1234
# Process ကို Force Stop လုပ်ခြင်း
```

> **မှတ်ထားရန်**
>
> - Process တိုင်းမှာ PID (Process ID) နံပါတ် ရှိပါတယ်။ `ps` ဒါမှမဟုတ် `htop` မှာ ရှာနိုင်ပါတယ်။
> - `kill` က Process ကို သူ့ဘာသာ သေသေချာချာ ပိတ်ခွင့်ပေးပါတယ်။ မပိတ်မှသာ `kill -9` ကို သုံးပါ။ `-9` က ချက်ချင်း ရပ်လိုက်လို့ မသိမ်းရသေးတဲ့ Data တွေ ပျောက်နိုင်ပါတယ်။

---

## 8. System Information

Server ရဲ့ OS, Disk, Memory အခြေအနေနဲ့ Command တွေ ဘယ်မှာ Install ထားလဲ စစ်တဲ့ Command များ။

### uname

Operating System Information ကြည့်ရန်။

```bash
uname -a
# OS Version နှင့် Kernel Information ကို ကြည့်ခြင်း
```

### df

Disk Usage ကြည့်ရန်။

```bash
df -h
# Disk Space အသုံးပြုမှုကို Human Readable Format ဖြင့် ပြခြင်း
```

### du

Folder Size ကြည့်ရန်။

```bash
du -sh node_modules
# node_modules Folder ၏ Size ကို ကြည့်ခြင်း
```

### free

Memory Usage ကြည့်ရန်။

```bash
free -h
# RAM နှင့် Swap Usage ကို ကြည့်ခြင်း
```

### which

Command Install Location ရှာရန်။

```bash
which docker
# Docker Executable ၏ Path ကို ပြခြင်း
```

Output

```bash
/usr/bin/docker
```

> **မှတ်ထားရန်**
>
> - `-h` (Human Readable) ထည့်ရင် Size တွေကို Bytes အစား KB, MB, GB နဲ့ ပြပါတယ်။
> - Disk ပြည့်နေရင် `df -h` နဲ့ ဘယ် Disk လဲ အရင်ကြည့်ပြီး၊ `du -sh *` နဲ့ ဘယ် Folder က နေရာများများ ယူနေလဲ ရှာပါ။

---

## 9. Networking Basics

Server တစ်ခုကို ချိတ်လို့ရလား၊ ဘယ် Port တွေ ဖွင့်ထားလဲ စစ်တဲ့ Command များ။

### ping

Connection စစ်ရန်။

```bash
ping google.com
# Google Server သို့ Reachable ဖြစ်မဖြစ် စစ်ခြင်း
```

### traceroute

Network Route ကြည့်ရန်။

```bash
traceroute github.com
# GitHub သို့ သွားသော Network Path ကို ကြည့်ခြင်း
```

### ip a

IP Address ကြည့်ရန်။

```bash
ip a
# Network Interface နှင့် IP Address များကို ပြခြင်း
```

### ss

Open Port များ ကြည့်ရန်။

```bash
ss -tuln
# Listen လုပ်နေသော Port များကို ကြည့်ခြင်း
```

> **မှတ်ထားရန်**
>
> - Linux မှာ `ping` က `Ctrl + C` မနှိပ်မချင်း ဆက် Run နေပါတယ်။ `ping -c 4 google.com` က လေးကြိမ်ပဲ ပို့ပါတယ်။
> - Website မတက်ရင် `ping` နဲ့ Server ကို ရောက်လား အရင်စစ်ပါ။ ပြီးရင် Server ပေါ်မှာ `ss -tuln` နဲ့ App က သူ့ Port ကို Listen လုပ်နေလား ကြည့်ပါ။

---

## 10. Shell Productivity

Command တွေကို မြန်မြန်ရိုက်ဖို့နဲ့ ဆက်တိုက် Run ဖို့ အထောက်အကူဖြစ်တဲ့ နည်းလမ်းများ။

### alias

Command Shortcut ပြုလုပ်ရန်။

```bash
alias gs='git status'
# git status အတွက် Shortcut တစ်ခု ဖန်တီးခြင်း
```

### set -e

Shell Script Error Handling အတွက်။

```bash
#!/bin/bash
set -e

npm run test
npm run build

# Command တစ်ခု Fail ဖြစ်သည်နှင့် Script ကို ရပ်တန့်စေခြင်း
```

### &&

ပထမ Command အောင်မြင်မှ ဒုတိယ Command Run မည်။

```bash
npm run build && npm run deploy
# Build Success ဖြစ်မှ Deploy ဆက်လုပ်ခြင်း
```

### ||

ပထမ Command Fail ဖြစ်မှ ဒုတိယ Command Run မည်။

```bash
npm run build || echo "Build Failed"
# Build Fail ဖြစ်ပါက Error Message ပြခြင်း
```

> **မှတ်ထားရန်**
>
> - Terminal ကို ပိတ်လိုက်ရင် `alias` တွေ ပျောက်သွားပါတယ်။ အမြဲသုံးချင်ရင် `~/.bashrc` ဒါမှမဟုတ် `~/.zshrc` ထဲမှာ ရေးထားပါ။
> - `Ctrl + R` နှိပ်ရင် အရင်က ရိုက်ခဲ့တဲ့ Command တွေထဲက ပြန်ရှာလို့ ရပါတယ်။ အပေါ်မြှား Key က နောက်ဆုံး Command ကို ပြန်ခေါ်ပေးပါတယ်။

---

## 11. Git အခြေခံ

Code ပြောင်းလဲမှုတွေကို မှတ်တမ်းတင်ဖို့နဲ့ Team နဲ့ မျှဝေဖို့ နေ့စဉ်သုံးတဲ့ Git Command များ။

### Repository Clone

```bash
git clone https://github.com/user/project.git
# Remote Repository ကို Local Machine သို့ Download လုပ်ခြင်း
```

### Status စစ်ခြင်း

```bash
git status
# Modified, Deleted, Untracked Files များကို စစ်ဆေးခြင်း
```

### Add Changes

```bash
git add .
# ပြောင်းလဲထားသော File များကို Staging Area သို့ ထည့်ခြင်း
```

### Commit

```bash
git commit -m "feat: add login page"
# Local Repository တွင် Snapshot တစ်ခုအဖြစ် သိမ်းဆည်းခြင်း
```

### Push

```bash
git push origin main
# Local Git Update များကို Remote Repository ၏ main Branch သို့ Push လုပ်ခြင်း
```

### Pull

```bash
git pull origin main
# Remote Repository မှ နောက်ဆုံး Update များကို Local သို့ Sync လုပ်ခြင်း
```

### History ကြည့်ခြင်း

```bash
git log --oneline --graph
# Commit History ကို Tree ပုံစံဖြင့် ကြည့်ခြင်း
```

### Branch ဖန်တီးခြင်း

```bash
git branch feature/auth
# feature/auth Branch အသစ် ဖန်တီးခြင်း
```

### Branch ပြောင်းခြင်း

```bash
git checkout feature/auth
# feature/auth Branch သို့ ပြောင်းခြင်း
```

### Branch Merge

```bash
git merge feature/auth
# feature/auth Branch မှ Code များကို လက်ရှိ Branch ထဲသို့ ပေါင်းစည်းခြင်း
```

> **မှတ်ထားရန်**
>
> - ပြောင်းလဲမှုတစ်ခုက အဆင့်သုံးဆင့် ဖြတ်ပါတယ်။ ပြင်နေဆဲ (Working Directory) → `git add` (Staging Area) → `git commit` (Repository)။ `git push` မလုပ်မချင်း Commit တွေက ကိုယ့်စက်ထဲမှာပဲ ရှိပါတယ်။
> - Git Version အသစ်တွေမှာ Branch ပြောင်းဖို့ `git switch feature/auth`၊ Branch အသစ် ဖန်တီးပြီး တစ်ခါတည်း ပြောင်းဖို့ `git switch -c feature/auth` ကိုလည်း သုံးနိုင်ပါတယ်။

---

## 12. Beginner Developer Workflow

Project အသစ် တစ်ခု စတင်တဲ့အခါ လုပ်လေ့ရှိတဲ့ Workflow တစ်ခု။ အပေါ်က အုပ်စုတွေထဲက Command တွေကို တစ်နေရာတည်းမှာ ပေါင်းသုံးထားတာပါ။

```bash
mkdir -p my-project/src my-project/tests
# Project Folder Structure ဖန်တီးခြင်း

cd my-project
# Project Folder ထဲသို့ ဝင်ခြင်း

git init
# Git Repository အသစ် စတင်ခြင်း

touch README.md .gitignore
# Project အတွက် အခြေခံ File များ ဖန်တီးခြင်း

echo "*.log" > .gitignore
# Log File များကို Git Tracking မှ ဖယ်ရှားခြင်း

echo "node_modules/" >> .gitignore
# Dependency Folder ကို Git Tracking မှ ဖယ်ရှားခြင်း

git status
# လက်ရှိ Git State ကို စစ်ဆေးခြင်း

git add .
# File အားလုံးကို Stage လုပ်ခြင်း

git commit -m "Initial project setup"
# ပထမဆုံး Commit ပြုလုပ်ခြင်း
```

> **မှတ်ထားရန်**
>
> - `>` က File ထဲကို အသစ်ရေးပြီး ရှိပြီးသားစာကို ဖျက်ပစ်ပါတယ် (Overwrite)။ `>>` က File ရဲ့ အဆုံးမှာ ဆက်ထည့်ပါတယ် (Append)။

ဒီ Guide ထဲက Command တွေကို ကျွမ်းကျင်သွားရင် Linux Server Management, Docker, Cloud Infrastructure, CI/CD, Backend Development နဲ့ DevOps လေ့လာတဲ့အခါ အများကြီး အထောက်အကူ ဖြစ်ပါလိမ့်မယ်။
