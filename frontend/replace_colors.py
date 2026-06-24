path = r"c:\Users\Maharshi\Smart Classroom Assistant\frontend\src\index.css"
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('88, 28, 135', '15, 23, 42')
content = content.replace('217, 119, 6', '2, 132, 199')
content = content.replace('79, 70, 229', '15, 23, 42')
content = content.replace('99, 102, 241', '15, 23, 42')

with open(path, 'w', encoding='utf-8') as f:
    f.write(content)
