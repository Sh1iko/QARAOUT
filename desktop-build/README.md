# QARAOUT • Windows x64

Запустите **QARAOUT.exe** двойным щелчком. Для игры нужен установленный Microsoft Edge WebView2 Runtime и .NET Framework 4.6.2 или новее. Запуск не требует прав администратора. На компьютере с установленным WebView2 игра работает без интернета. Ссылки в титрах открываются в обычном браузере.

Ресурсы распаковываются при первом запуске сборки в папку %LOCALAPPDATA%\QARAOUT\Build-… . Прогресс хранится отдельно в %LOCALAPPDATA%\QARAOUT\Profile и сохраняется при смене сборки. У браузерной версии отдельное сохранение.

## Сборка для разработчика

1. Выполните npm.cmd ci и npm.cmd run build в корне проекта. В dist должны быть index.html, game.js, style.css и ресурсы.
2. Откройте PowerShell в desktop-build. Нужны Python 3 с Pillow и системный компилятор .NET Framework для x64.
3. Выполните команду ниже. При первой сборке скрипт скачает Microsoft.Web.WebView2 из NuGet и проверит SHA-256 архива. Для следующих сборок он использует локальную копию.

~~~powershell
python package.py
~~~

Для автоматической проверки без отображения окна выполните следующие команды. Тест использует отдельный профиль в папке smoke. Он проверяет загрузку интерфейса и стилей, работу JavaScript и localStorage, поддержку полноэкранного режима и декодирование пяти аудиофайлов.

~~~powershell
python -c "import subprocess; subprocess.run(['./QARAOUT.exe','--check'],check=True,timeout=30)"
Get-Content .\smoke\result.txt
~~~

Для передачи игроку достаточно одного файла QARAOUT.exe. Лицензии SDK, шрифтов и сведения о музыке включены в сборку.
