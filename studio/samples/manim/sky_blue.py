"""30 s science sample: why is the sky blue? (manim CE 0.19, no LaTeX needed)."""
from manim import *
import numpy as np

class SkyBlue(Scene):
    def construct(self):
        self.camera.background_color = "#0b1020"
        title = Text("Why is the sky blue?", font_size=54, weight=BOLD)
        self.play(Write(title), run_time=2)
        self.wait(1)
        self.play(title.animate.scale(0.6).to_edge(UP), run_time=1)

        sun = Circle(radius=0.7, color=YELLOW, fill_opacity=1).shift(LEFT * 5.2 + UP * 1.2)
        rays = VGroup(*[Line(ORIGIN, RIGHT * 0.35, color=YELLOW).shift(sun.get_center() + 0.95 * np.array([np.cos(a), np.sin(a), 0])).rotate(a, about_point=sun.get_center() + 0.95 * np.array([np.cos(a), np.sin(a), 0])) for a in np.linspace(0, TAU, 12, endpoint=False)])
        air = VGroup(*[Dot(np.array([x, y, 0]), radius=0.06, color=GREY_B) for x in np.linspace(-1.5, 2.5, 6) for y in np.linspace(-1.5, 1.5, 4)])
        self.play(FadeIn(sun), Create(rays), run_time=1.5)
        self.play(LaggedStart(*[FadeIn(d) for d in air], lag_ratio=0.05), run_time=1.5)
        lbl = Text("air molecules", font_size=26, color=GREY_B).next_to(air, DOWN)
        self.play(FadeIn(lbl), run_time=0.8)

        def wave(color, freq, y):
            return FunctionGraph(lambda x: y + 0.18 * np.sin(freq * x), x_range=[-4.4, -1.8], color=color, stroke_width=4)
        red, blue = wave(RED, 4, 0.5), wave(BLUE, 11, -0.4)
        self.play(Create(red), Create(blue), run_time=2)
        tr = Text("red: long wave", font_size=24, color=RED).next_to(red, UP, buff=0.1)
        tb = Text("blue: short wave", font_size=24, color=BLUE).next_to(blue, DOWN, buff=0.1)
        self.play(FadeIn(tr), FadeIn(tb), run_time=1)
        # red passes straight through, blue scatters in every direction
        self.play(red.animate.shift(RIGHT * 7), tr.animate.shift(RIGHT * 7), run_time=2.5)
        hit = air[9].get_center()
        self.play(blue.animate.move_to(hit), FadeOut(tb), run_time=1.5)
        arrows = VGroup(*[Arrow(hit, hit + 1.6 * np.array([np.cos(a), np.sin(a), 0]), color=BLUE, buff=0, stroke_width=4) for a in np.linspace(0, TAU, 8, endpoint=False)])
        self.play(FadeOut(blue), FadeOut(lbl), GrowFromCenter(arrows), Flash(hit, color=BLUE, flash_radius=0.5), run_time=1.5)
        law = Text("Short waves scatter ~5x more (Rayleigh scattering)", font_size=28, color=BLUE_B).to_edge(DOWN)
        self.play(Write(law), run_time=2)
        self.wait(2)
        sky = Rectangle(width=16, height=9, fill_color=BLUE_D, fill_opacity=0.85, stroke_width=0)
        end = Text("Scattered blue light fills the sky.", font_size=40)
        self.play(FadeIn(sky), FadeOut(VGroup(arrows, air, sun, rays, law, red, tr)), run_time=2)
        self.play(Write(end), run_time=2)
        self.wait(4)
