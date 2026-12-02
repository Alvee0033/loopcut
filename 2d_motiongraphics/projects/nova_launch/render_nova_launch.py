#!/usr/bin/env python3
import os, sys
sys.path.insert(0, "/home/alvee/Desktop/video_studio/2d_motiongraphics/shared")
import render_template

if __name__ == "__main__":
    PROJECT_DIR = os.path.dirname(os.path.abspath(__file__))
    render_template.render(
        project_dir=PROJECT_DIR,
        html_file="preview_nova_launch.html",
        audio_file="nova_launch_audio.m4a",
        output_mp4="/home/alvee/Desktop/video_studio/Rendered_Videos/nova_launch_1080x1920.mp4",
        duration=60.0,
        fps=30,
    )
