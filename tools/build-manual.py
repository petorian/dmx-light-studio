"""Build both matching offline manuals; stale translations block the build."""
import argparse
from manual_locales import LANGUAGES,content
from manual_render import configure,build_html,build_pdf
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pdf',action='store_true')
    args=parser.parse_args()
    # Validate both languages before writing any output.
    for language in LANGUAGES:content(language)
    for language in LANGUAGES:
        configure(language);build_html()
        if args.pdf:build_pdf()
