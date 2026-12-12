# -*- coding: utf-8 -*-
"""把题库生成两份 A4 PDF：学生版（纯题目）+ 答案解析版。"""
import json
import os
import subprocess
import sys

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (BaseDocTemplate, Frame, KeepTogether,
                                PageBreak, PageTemplate, Paragraph, Spacer,
                                Table, TableStyle)

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, 'exports')
FONT_DIR = r'C:\Windows\Fonts'

for name, file in [('CN', 'msyh.ttc'), ('CNB', 'msyhbd.ttc')]:
    pdfmetrics.registerFont(TTFont(name, os.path.join(FONT_DIR, file), subfontIndex=0))

TYPE = {'single': '单选', 'multi': '多选', 'judge': '判断', 'blank': '填空'}
DIFF = {1: '基础', 2: '中等', 3: '较难'}
BLUE = colors.HexColor('#1e40af')
LIGHT = colors.HexColor('#eff6ff')


def esc(s):
    return (str(s or '').replace('&', '&amp;').replace('<', '&lt;')
            .replace('>', '&gt;').replace('"', '&quot;'))


def styles():
    ss = getSampleStyleSheet()
    return {
        'cover_tag': ParagraphStyle('ct', fontName='CN', fontSize=11, leading=18,
                                    textColor=BLUE, alignment=TA_CENTER, spaceBefore=6),
        'cover_title': ParagraphStyle('cw', fontName='CNB', fontSize=30, leading=44,
                                      textColor=BLUE, alignment=TA_CENTER, spaceBefore=28, spaceAfter=10),
        'cover_sub': ParagraphStyle('cs', fontName='CN', fontSize=14, leading=24,
                                    alignment=TA_CENTER, textColor=colors.HexColor('#475569')),
        'cover_meta': ParagraphStyle('cm', fontName='CN', fontSize=10, leading=18,
                                     alignment=TA_CENTER, textColor=colors.HexColor('#94a3b8'), spaceBefore=40),
        'book': ParagraphStyle('bk', fontName='CNB', fontSize=17, leading=26,
                               textColor=BLUE, spaceBefore=8, spaceAfter=10),
        'chap': ParagraphStyle('cp', fontName='CNB', fontSize=12.5, leading=20,
                               textColor=colors.HexColor('#334155'), spaceBefore=12, spaceAfter=6),
        'no': ParagraphStyle('no', fontName='CNB', fontSize=11, leading=16, textColor=BLUE),
        'meta': ParagraphStyle('mt', fontName='CN', fontSize=8.5, leading=12,
                               textColor=colors.HexColor('#64748b')),
        'stem': ParagraphStyle('st', fontName='CN', fontSize=10.5, leading=16,
                               textColor=colors.HexColor('#111827'), spaceBefore=2, spaceAfter=2),
        'opt': ParagraphStyle('op', fontName='CN', fontSize=9.5, leading=14,
                              textColor=colors.HexColor('#334155')),
        'ans': ParagraphStyle('an', fontName='CN', fontSize=9.5, leading=15,
                              textColor=colors.HexColor('#15803d'), spaceBefore=4),
        'exp': ParagraphStyle('ex', fontName='CN', fontSize=9, leading=14,
                              textColor=colors.HexColor('#475569'), spaceBefore=2),
        'idx': ParagraphStyle('ix', fontName='CN', fontSize=8.5, leading=13,
                              textColor=colors.HexColor('#334155')),
    }


def answer_text(q):
    t = q['type']
    if t == 'single':
        return 'ABCDEFGH'[q['ans']] + '. ' + str(q['opts'][q['ans']] or '')
    if t == 'multi':
        return '、'.join('ABCDEFGH'[i] for i in q['ans'])
    if t == 'judge':
        return '正确' if q['ans'] else '错误'
    return '、'.join(str(g).split('|')[0] for g in q['ans'])


def on_page(canvas, doc):
    canvas.saveState()
    canvas.setFont('CN', 8)
    canvas.setFillColor(colors.HexColor('#94a3b8'))
    canvas.drawString(13 * mm, 10 * mm, '高中理科自学助手 · 刷题题库（人教版2019课标版）')
    canvas.drawRightString(A4[0] - 13 * mm, 10 * mm, '第 %d 页' % doc.page)
    canvas.setStrokeColor(colors.HexColor('#e2e8f0'))
    canvas.line(13 * mm, 13 * mm, A4[0] - 13 * mm, 13 * mm)
    canvas.restoreState()


def build(data, with_answers, out_path, title):
    st = styles()
    doc = BaseDocTemplate(out_path, pagesize=A4,
                          leftMargin=15 * mm, rightMargin=13 * mm,
                          topMargin=15 * mm, bottomMargin=17 * mm,
                          title=title, author='高中理科自学助手')
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='main')
    doc.addPageTemplates([PageTemplate(id='all', frames=[frame], onPage=on_page)])

    story = []
    story.append(Spacer(1, 42 * mm))
    story.append(Paragraph('人教版 2019 课标版 · 自学配套', st['cover_tag']))
    story.append(Paragraph(title, st['cover_title']))
    n_bio = sum(1 for q in data['quiz'] if q['subject'] == 'bio')
    n_phy = len(data['quiz']) - n_bio
    story.append(Paragraph('生物 %d 题 · 物理 %d 题 · 共 %d 题' % (n_bio, n_phy, len(data['quiz'])), st['cover_sub']))
    story.append(Paragraph('题型：单选 / 多选 / 判断 / 填空　|　按章节编排', st['cover_sub']))
    story.append(Paragraph('版本：%s　|　生成日期：%s' % (
        '答案解析版' if with_answers else '学生练习版',
        __import__('datetime').date.today().strftime('%Y-%m-%d')), st['cover_meta']))
    story.append(PageBreak())

    lookup = data['lookup']
    for sub, sub_name in [('bio', '高中生物学'), ('phy', '高中物理')]:
        qs = [q for q in data['quiz'] if q['subject'] == sub]
        if not qs:
            continue
        story.append(Paragraph(sub_name + ' · 共 %d 题' % len(qs), st['book']))
        # 按册/章分组，保持题库原顺序
        groups = []
        for q in qs:
            meta = lookup.get(q['sid'], {})
            key = (meta.get('book', ''), meta.get('chapter', ''))
            if not groups or groups[-1][0] != key:
                groups.append((key, []))
            groups[-1][1].append(q)
        last_book = None
        qno = 0  # 全书连续编号，与答案速查表一致
        for (book, chapter), items in groups:
            if book != last_book:
                if last_book is not None:
                    story.append(Spacer(1, 6 * mm))
                story.append(Paragraph(esc(book), st['chap']))
                last_book = book
            story.append(Paragraph(esc(chapter) + '　<font size="8" color="#94a3b8">%d 题</font>' % len(items), st['chap']))
            for q in items:
                qno += 1
                meta = lookup.get(q['sid'], {})
                head = ('<b><font color="#1e40af">%d.</font></b>　'
                        '<font backColor="#eff6ff" color="#2563eb">%s</font>　'
                        '<font color="#64748b">%s · %s</font>') % (
                            qno, TYPE.get(q['type'], q['type']), DIFF.get(q['diff'], ''),
                            esc(meta.get('section', '')))
                lines = [Paragraph(head, st['meta']), Paragraph(esc(q['q']), st['stem'])]
                if q['type'] == 'judge':
                    lines.append(Paragraph('A. 正确　　B. 错误', st['opt']))
                elif q.get('opts'):
                    opts = q['opts']
                    half = (len(opts) + 1) // 2
                    for j in range(0, len(opts), 2):
                        s = 'ABCDEFGH'[j] + '. ' + esc(opts[j])
                        if j + 1 < len(opts):
                            s += '　　' + 'ABCDEFGH'[j + 1] + '. ' + esc(opts[j + 1])
                        lines.append(Paragraph(s, st['opt']))
                if with_answers:
                    lines.append(Paragraph('<b>答案：</b>' + esc(answer_text(q)), st['ans']))
                    lines.append(Paragraph('<b>解析：</b>' + esc(q['exp']), st['exp']))
                lines.append(Spacer(1, 2.5 * mm))
                story.append(KeepTogether(lines))
        story.append(PageBreak())

    if with_answers:
        story.append(Paragraph('答案速查表', st['book']))
        for sub, sub_name in [('bio', '生物'), ('phy', '物理')]:
            qs = [q for q in data['quiz'] if q['subject'] == sub]
            story.append(Paragraph(sub_name + '（共 %d 题）' % len(qs), st['chap']))
            rows, row = [], []
            for i, q in enumerate(qs, 1):
                row.append(Paragraph('<b>%d.</b> %s' % (i, esc(answer_text(q))), st['idx']))
                if len(row) == 2:
                    rows.append(row); row = []
            if row:
                rows.append(row)
            t = Table(rows, colWidths=[doc.width / 2.0] * 2)
            t.setStyle(TableStyle([
                ('VALIGN', (0, 0), (-1, -1), 'TOP'),
                ('LEFTPADDING', (0, 0), (-1, -1), 4),
                ('RIGHTPADDING', (0, 0), (-1, -1), 4),
                ('TOPPADDING', (0, 0), (-1, -1), 2),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 2),
            ]))
            story.append(t)
            story.append(Spacer(1, 5 * mm))

    doc.build(story)
    return out_path


def main():
    js = os.path.join(BASE, 'tools', 'export-quiz-json.js')
    node = os.environ.get('NODE_EXE', 'node')
    data = json.loads(subprocess.check_output([node, js]).decode('utf-8'))
    os.makedirs(OUT, exist_ok=True)
    for with_ans, name, title in [
        (False, '高中理科刷题题库-学生版.pdf', '高中生物 + 物理刷题题库'),
        (True, '高中理科刷题题库-答案解析版.pdf', '高中生物 + 物理刷题题库'),
    ]:
        path = os.path.join(OUT, name)
        build(data, with_ans, path, title)
        print('生成:', path, os.path.getsize(path) // 1024, 'KB')


if __name__ == '__main__':
    main()
