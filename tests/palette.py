"""WCAG relative luminance on the lightest/darkest UI palette combinations."""
def luminance(code):
    def linear(i):
        s = int(code[i:i+2],16)/255
        return s/12.92 if s<=.04045 else ((s+.055)/1.055)**2.4
    return sum(k*linear(i) for i,k in zip((0,2,4),(.2126,.7152,.0722)))

for fg,bg,minimum in [
    ("163d32","72deef",4.5),("163d32","ffebad",4.5),
    ("163d32","ebf8ec",4.5),("ffffff","146249",4.5),
    ("475951","edf0ec",4.5),("663710","ffebad",4.5),
    ("962c17","fffef8",4.5),("763c14","fff3c4",4.5),
    ("ad3a19","d5f5dd",3),("255942","edf0ec",3),
    ("183c37","e3efd9",3)]:
    a,b = sorted([luminance(fg),luminance(bg)])
    ratio = (b+.05)/(a+.05)
    print(fg,bg,round(ratio,2))
    assert ratio >= minimum
