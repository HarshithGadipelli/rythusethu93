from PIL import Image
import sys

def make_transparent(img_path, out_path):
    try:
        img = Image.open(img_path)
        img = img.convert("RGBA")
        data = img.getdata()
        
        new_data = []
        for item in data:
            # Change all white (also shades of whites)
            # to transparent
            if item[0] > 240 and item[1] > 240 and item[2] > 240:
                new_data.append((255, 255, 255, 0))
            else:
                new_data.append(item)
                
        img.putdata(new_data)
        img.save(out_path, "PNG")
        print("Success")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    make_transparent(
        r"C:\Users\CHARAN\.gemini\antigravity-ide\brain\a0a7903f-2542-4b1c-8dcc-4664c9d17f09\agent_bike_rythusethu_1781234907604.png",
        r"c:\RythuSethu\frontend\public\agent_bike_final.png"
    )
