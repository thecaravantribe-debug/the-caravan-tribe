import asyncio, sys, os
from playwright.async_api import async_playwright
fmt=sys.argv[1]; FPS=30; DUR=8.0
sizes={'land':(1920,1080),'vert':(1080,1920),'sq':(1080,1080)}
async def main():
    W,H=sizes[fmt]; out=f'frames_{fmt}'; os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':W,'height':H})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(f'http://localhost:8130/promo.html?f={fmt}'); await pg.evaluate('window.ready'); await pg.wait_for_timeout(300)
        n=int(FPS*DUR)
        for i in range(n):
            await pg.evaluate(f'setT({i/FPS})')
            await pg.screenshot(path=f'{out}/{i:04d}.png', type='png')
        print(fmt,'frames',n,'ERRORS',errs); await b.close()
asyncio.run(main())
