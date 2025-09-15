#!/bin/bash

# Script build Next.js ra thư mục .next

echo "🚀 Bắt đầu build dự án Next.js..."

# Kiểm tra thư mục hiện tại có package.json không
if [ ! -f "package.json" ]; then
  echo "❌ Không tìm thấy package.json. Hãy chạy script từ thư mục gốc của dự án."
  exit 1
fi

# Cài đặt dependencies nếu chưa có
echo "📦 Đang cài đặt dependencies..."
npm install
