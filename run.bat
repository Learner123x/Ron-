@echo off
cd /d "%~dp0"
python -m venv .venv
.venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt

echo.
echo 🤖  Starting RON...
streamlit run app.py --server.port 8501
pause
