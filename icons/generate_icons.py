#!/usr/bin/env python3
import zlib
import struct
import os

def write_png(filename, width, height, pixels):
    raw_data = bytearray()
    for y in range(height):
        raw_data.append(0)
        for x in range(width):
            rgb = pixels[y * width + x]
            raw_data.extend(rgb)
            
    compressor = zlib.compressobj()
    compressed_data = compressor.compress(raw_data) + compressor.flush()
    
    def make_chunk(chunk_type, data):
        length = struct.pack('!I', len(data))
        chunk = chunk_type + data
        crc = struct.pack('!I', zlib.crc32(chunk) & 0xFFFFFFFF)
        return length + chunk + crc
        
    ihdr_data = struct.pack('!IIBBBBB', width, height, 8, 2, 0, 0, 0)
    
    png = bytearray(b'\x89PNG\r\n\x1a\n')
    png.extend(make_chunk(b'IHDR', ihdr_data))
    png.extend(make_chunk(b'IDAT', compressed_data))
    png.extend(make_chunk(b'IEND', b''))
    
    with open(filename, 'wb') as f:
        f.write(png)

def generate_icon(size, filename):
    pixels = []
    bg_color = (255, 255, 255)
    border_color = (160, 160, 160)
    blue_color = (68, 114, 196)
    yellow_color = (255, 192, 0)
    red_color = (237, 125, 49)
    text_color = (80, 80, 80)

    for y in range(size):
        for x in range(size):
            if x == 0 or x == size - 1 or y == 0 or y == size - 1:
                pixels.append(border_color)
                continue
                
            if y == int(size * 0.2) or y == int(size * 0.25):
                if int(size * 0.15) <= x <= int(size * 0.85):
                    pixels.append(text_color)
                    continue

            bar_top = int(size * 0.45)
            bar_bottom = int(size * 0.82)
            if bar_top <= y <= bar_bottom:
                if int(size * 0.2) <= x <= int(size * 0.35):
                    pixels.append(blue_color)
                    continue
                if int(size * 0.42) <= x <= int(size * 0.57):
                    pixels.append(yellow_color)
                    continue
                if int(size * 0.64) <= x <= int(size * 0.79):
                    pixels.append(red_color)
                    continue
            
            pixels.append(bg_color)

    write_png(filename, size, size, pixels)

if __name__ == "__main__":
    os.makedirs("/home/paimoon/openaslist/icons", exist_ok=True)
    generate_icon(16, "/home/paimoon/openaslist/icons/icon16.png")
    generate_icon(48, "/home/paimoon/openaslist/icons/icon48.png")
    generate_icon(128, "/home/paimoon/openaslist/icons/icon128.png")
