
# Python base image
FROM python:3.15-slim

# Container working directory
WORKDIR /app

# Requirements file copy
COPY requirements.txt .

# Install Python dependencies
RUN pip install --no-cache-dir -r requirements.txt

# Backend source code copy
COPY . .

# FastAPI port
EXPOSE 8000

# Start FastAPI application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
