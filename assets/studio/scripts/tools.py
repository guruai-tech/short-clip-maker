"""หาโปรแกรมที่ต้องใช้: ffmpeg (มากับแพ็กเกจ imageio-ffmpeg ไม่ต้องติดตั้งเอง) และ node"""
import shutil
import subprocess


def ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def run_ffmpeg(*args):
    r = subprocess.run([ffmpeg(), "-y", "-v", "error", *map(str, args)], capture_output=True)
    if r.returncode:
        raise SystemExit("ffmpeg ผิดพลาด: " + r.stderr.decode("utf-8", "replace")[-600:])
    return r.stdout


def node():
    found = shutil.which("node")
    if not found:
        raise SystemExit("ไม่พบ Node.js ติดตั้งจาก https://nodejs.org (เลือกตัว LTS) แล้วเปิดแอปใหม่")
    return found
