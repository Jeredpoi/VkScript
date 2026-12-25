#!/usr/bin/env python3
"""Фоны: превью в src/45-walls.js, фото — в walls/*.mp4 (ВК не пускает чужие картинки, а видео пускает).
Видео — Mixkit, фото — Pexels, обе лицензии бесплатные. Нужны pillow и ffmpeg."""
import base64, io, os, subprocess, tempfile, urllib.request
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = [
 ('winter', 'Снегопад', 'v', 8412, '#a9c4dc'), ('winter', 'Ельник', 'v', 9933, '#9fb8c4'), ('winter', 'Камин', 'v', 2707, '#e8864c'), ('winter', 'Огоньки', 'v', 12547, '#7f9fe0'),
 ('winter', 'Проспект в снегу', 'p', 21674832, '#d8b484'), ('winter', 'Тихая улица', 'p', 21838613, '#e8a45c'), ('winter', 'Звёздная ночь', 'p', 18823659, '#a08ad6'), ('winter', 'Метель', 'p', 754147, '#a9c0d0'),
 ('winter', 'Домик в лесу', 'p', 2403402, '#e89a5c'), ('winter', 'Шале', 'p', 6550342, '#d8b070'), ('winter', 'Хижина', 'p', 3551230, '#e8705c'), ('winter', 'Полярная ночь', 'p', 35813158, '#6f9fe0'),
 ('winter', 'Одинокий дом', 'p', 7451146, '#6f94d8'), ('winter', 'Поляна', 'p', 3540375, '#e0a070'), ('winter', 'Холмы', 'v', 35064, '#6fb0d0'), ('winter', 'Верхушки елей', 'v', 19436, '#c9b070'),
 ('city', 'Мегаполис', 'v', 28707, '#e8a04c'), ('city', 'Небоскрёбы', 'v', 49847, '#8fc4a0'), ('city', 'Центр', 'v', 42342, '#8fa4d0'), ('city', 'Развязка', 'v', 11, '#e88a4c'),
 ('city', 'Барселона', 'v', 4066, '#e8b04c'), ('city', 'Гонконг', 'p', 16732094, '#7f9fe8'), ('city', 'Огни до горизонта', 'v', 44690, '#d8a878'),
 ('sky', 'Зелёное сияние', 'v', 4035, '#8fd05c'), ('sky', 'Сияние в облаках', 'v', 4039, '#a894d0'), ('sky', 'Рассвет в горах', 'v', 4040, '#e8a05c'),
 ('calm', 'Туманный лес', 'v', 50861, '#a0b8a8'), ('calm', 'Тропики', 'v', 2168, '#e87a6c'), ('calm', 'Костёр', 'v', 22730, '#e8864c'), ('calm', 'Волны на закате', 'v', 1927, '#e0a06c'), ('calm', 'Море сверху', 'v', 34971, '#6fb0b8'),
 ('cars', 'Skyline', 'p', 8590613, '#e85c5c'), ('cars', 'Supra', 'p', 7465819, '#e85c5c'), ('cars', 'GT-R', 'p', 18818784, '#5ca8e8'), ('cars', 'JDM', 'p', 18818779, '#6f8fe8'),
 ('city', 'Ночной Токио', 'v', 28687, '#f0705c'), ('city', 'Токийская башня', 'v', 20061, '#ff8a4c'), ('city', 'Улица', 'v', 20077, '#e8b56a'), ('city', 'Проспект', 'v', 49846, '#e88a4c'),
 ('city', 'Мост', 'v', 27724, '#9fb4c4'), ('city', 'Залив', 'v', 4455, '#c9bf7a'), ('city', 'Мокрый асфальт', 'v', 4331, '#a58ad6'), ('city', 'Дождь на стекле', 'v', 2846, '#e8a04c'),
 ('city', 'Вывески', 'v', 4447, '#e86a7a'), ('city', 'Отель', 'v', 41154, '#e8704c'), ('city', 'Фонарь', 'v', 4109, '#e8a04c'),
 ('sky', 'Сияние', 'v', 4038, '#5cc4ac'), ('sky', 'Озеро', 'v', 4037, '#a3c25a'), ('sky', 'Гроза', 'v', 29354, '#7f9fe0'), ('sky', 'Звёздный дождь', 'v', 14468, '#c096d0'),
 ('sky', 'Галактика', 'v', 1610, '#a9b4d0'), ('sky', 'Горы', 'v', 4148, '#8fa4d8'), ('sky', 'Луна', 'v', 4433, '#c4c0ae'), ('sky', 'Кровавая луна', 'v', 4080, '#e0705c'), ('sky', 'Закат', 'v', 4119, '#e8944c'),
 ('calm', 'Дымка', 'v', 50956, '#a9b8c0'), ('calm', 'Тёмная вода', 'v', 1965, '#8fa8b0'), ('calm', 'Золотая вода', 'v', 27753, '#d8a85c'),
 ('cars', 'BMW M5', 'p', 17888840, '#4cb8b0'), ('cars', 'Mercedes', 'p', 27517027, '#e8944c'), ('cars', 'Nissan 370Z', 'p', 919073, '#e8604c'), ('cars', 'Huracán', 'p', 27968215, '#c0c4cc'),
 ('cars', 'Lancer Evolution', 'p', 12590851, '#e85c5c'), ('cars', 'Заправка', 'p', 13010595, '#8f84e8'), ('cars', 'Сходка', 'p', 9661473, '#e85c6c'), ('cars', 'Aventador', 'p', 8664298, '#b8bcc4'),
 ('cars', 'Огни трассы', 'v', 4067, '#c08ad0'), ('cars', 'За рулём', 'v', 42039, '#d8a85c'), ('cars', 'Мотоцикл', 'v', 4136, '#e8944c'),
]
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}), timeout=30).read()
out = ['// ───── список фонов ─────', '// Файл собирает tools/walls.py: раздел, название, вид (v — видео Mixkit, p — фото из walls/), id, акцент, превью', 'const WALLS = [']
for cat, name, k, i, acc in W:
    u = f'https://assets.mixkit.co/videos/{i}/{i}-thumb-360-0.jpg' if k == 'v' else f'https://images.pexels.com/photos/{i}/pexels-photo-{i}.jpeg?auto=compress&cs=tinysrgb&w=1920'
    im = Image.open(io.BytesIO(get(u))).convert('RGB')
    def crop(w, h):
        r = max(w / im.width, h / im.height); b = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
        x, y = (b.width - w) // 2, (b.height - h) // 2
        return b.crop((x, y, x + w, y + h))
    if k == 'p' and not os.path.exists(f'{ROOT}/walls/{i}.mp4'):
        with tempfile.TemporaryDirectory() as t:
            crop(1920, 1080).save(t + '/a.png')
            subprocess.run(["ffmpeg", '-y', '-loglevel', 'error', '-i', t + '/a.png', '-frames:v', '1', '-c:v', 'libx264', '-crf', '21', '-preset', 'veryslow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{ROOT}/walls/{i}.mp4'], check=True)
    b = io.BytesIO(); crop(256, 144).save(b, 'WEBP', quality=62, method=6)
    out.append(f"  {{ c: '{cat}', n: '{name}', k: '{k}', id: {i}, a: '{acc}', t: '{base64.b64encode(b.getvalue()).decode()}' }},")
out.append('];')
open(f'{ROOT}/src/45-walls.js', 'w').write('\n'.join(out) + '\n')
