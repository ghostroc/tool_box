#!/usr/bin/env python3
"""Post-process uni-app mp-weixin build output to fix known issues."""
import re, sys, os

WXML_PATH = 'dist/build/mp-weixin/components/WheelCanvas.wxml'

def fix_wheel_canvas():
    """Remove broken wx:if r0 wrapping around canvas elements."""
    if not os.path.exists(WXML_PATH):
        print(f'  skip: {WXML_PATH} not found')
        return
    with open(WXML_PATH, 'r') as f:
        content = f.read()
    old = content
    content = re.sub(r'<block wx:if="\{\{r\d+\}\}">', '', content)
    content = content.replace('</block>', '')
    if content != old:
        with open(WXML_PATH, 'w') as f:
            f.write(content)
        print('  fixed: WheelCanvas.wxml (removed r0 wrapping)')
    else:
        print('  skip: WheelCanvas.wxml (no changes needed)')

if __name__ == '__main__':
    print('[mp-weixin postbuild]')
    fix_wheel_canvas()
    print('[mp-weixin postbuild] done')
