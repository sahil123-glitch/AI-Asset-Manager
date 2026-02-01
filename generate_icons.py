"""
Script to generate PNG icons from SVG for the Chrome extension.
Uses PIL/Pillow and cairosvg (if available) or creates simple PNG icons.
"""
import os
from PIL import Image, ImageDraw

def create_gradient_icon(size):
    """Create a gradient icon with a book symbol."""
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    for y in range(size):
        for x in range(size):
            r = int(88 + (163 - 88) * (x + y) / (2 * size))
            g = int(166 + (113 - 166) * (x + y) / (2 * size))
            b = int(255 + (247 - 255) * (x + y) / (2 * size))
            
            corner_radius = size // 5
            if x < corner_radius and y < corner_radius:
                if (corner_radius - x) ** 2 + (corner_radius - y) ** 2 > corner_radius ** 2:
                    continue
            elif x >= size - corner_radius and y < corner_radius:
                if (x - (size - corner_radius)) ** 2 + (corner_radius - y) ** 2 > corner_radius ** 2:
                    continue
            elif x < corner_radius and y >= size - corner_radius:
                if (corner_radius - x) ** 2 + (y - (size - corner_radius)) ** 2 > corner_radius ** 2:
                    continue
            elif x >= size - corner_radius and y >= size - corner_radius:
                if (x - (size - corner_radius)) ** 2 + (y - (size - corner_radius)) ** 2 > corner_radius ** 2:
                    continue
            
            img.putpixel((x, y), (r, g, b, 255))
    
    center_x = size // 2
    line_width = max(1, size // 16)
    
    top = size // 4
    bottom = size * 3 // 4
    left = size // 4
    right = size * 3 // 4
    
    for i in range(-line_width, line_width + 1):
        for y in range(top, bottom):
            if 0 <= center_x + i < size:
                img.putpixel((center_x + i, y), (255, 255, 255, 255))
    
    for i in range(-line_width, line_width + 1):
        for x in range(left, center_x):
            if 0 <= top + i < size:
                img.putpixel((x, top + i), (255, 255, 255, 255))
        for x in range(center_x, right):
            if 0 <= top + i < size:
                img.putpixel((x, top + i), (255, 255, 255, 255))
    
    return img

def main():
    """Generate all icon sizes."""
    sizes = [16, 48, 128]
    output_dir = 'extension/icons'
    
    os.makedirs(output_dir, exist_ok=True)
    
    for size in sizes:
        icon = create_gradient_icon(size)
        icon.save(f'{output_dir}/icon{size}.png')
        print(f'Created icon{size}.png')

if __name__ == '__main__':
    main()
