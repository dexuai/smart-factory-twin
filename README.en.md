<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dexu-reverse.svg">
  <img src="docs/images/dexu.svg" width="163" alt="DEXU · 德旭智联">
</picture>

# Smart Factory Digital Twin · 3D Community Edition

**[Try the live demo](https://sftdemo.dexuai.com/)** · [Download source ZIP](https://github.com/dexuai/smart-factory-twin/archive/refs/heads/main.zip) · [简体中文](README.md) · [Contact DEXU](#contact-dexu)

Follow an order for 18 flanges through a 3D machine shop. Select a machine to see what it is working on, or track one part from the raw material store through machining and inspection. You can replay any handoff and see why two parts end up in quarantine.

![Factory overview showing five CNC machines in operation and four automated guided vehicles moving between two machining cells, storage and inspection](docs/images/factory-overview-en.png)

*Work order WO-001 at 02:36. The panel on the right shows machining progress for each CNC. The bottom row counts parts at each stage. Both screenshots show the browser simulation running from this repository.*

The demo opens in Chinese if Chinese is your browser’s preferred language, and in English otherwise. Select **English** or **中文** in the header to switch without restarting the order. The 3D demo and 2D tutorial share your choice when browser storage is available.

## Follow part P-04

1. The demo opens with a batch in progress. Select **Restart** to see the first blank leave storage. To follow a specific part, open **Part tracking**, choose **P-04** and select **Follow**.
2. Watch automated guided vehicle **AGV-04** deliver the blank to **CNC-04**. Select **Robot loading** in the event list to pause during the handoff. Drag the scene to see the gripper from another angle.
3. Resume playback or jump to **Robot unloading** and **Dimensional check**. **AGV-01** takes the machined part to **QC-01**. After it passes inspection, P-04 goes into finished goods storage.

![An orange robot grips the blank for P-04 beside CNC-04, with a yellow AGV at the docking point and the part timeline on the right](docs/images/cnc-detail-en.png)

*At 01:12 the robot holds P-04 in front of CNC-04. The highlighted loading step began at 01:10.*

## Try another order

| Try this | What to look for |
| --- | --- |
| Finish the default order at **16×** speed. | Of 18 parts, 16 go into storage and P-07 and P-14 go to quarantine. The five CNCs process 4, 4, 4, 3 and 3 parts respectively. |
| Select P-07 under **Part tracking**. | Jump to **Dimensional check** and **Quarantine** and compare its route with P-04. |
| Open **+ New order**, enter 5 and choose **Quarantine every 3rd part**. Select **Start production**. | Four parts pass and one goes to quarantine. Batch sizes range from 1 to 60. A new order replaces the current run. |

The two machining cells share four AGVs, nine robotic arms and two inspection stations. Select a machine, a label or a device under **Overview** for a close-up. Drag to rotate, right-drag to pan and use the wheel or pinch to zoom. Press Space to pause or resume and Esc to return to the overview.

## Contact DEXU

Planning a digital twin for your factory? Tell us which machines you use and what you want to improve. For example, do you need to see when a CNC is waiting for material or trace a part’s inspection history? We can help assess connectivity and define a pilot for your production line.

**Business inquiries**

Phone · +86 186 7559 5606

Email · [business@dexuai.com](mailto:business@dexuai.com)

Website · [dexuai.com](https://dexuai.com)

<img src="docs/images/dexu-wechat.png" alt="Scan with WeChat to contact DEXU" width="135">

Scan with WeChat or select **Contact DEXU** at the top of the demo to call or email us.

## Run offline

Extract the entire ZIP and keep the directory structure intact. Open the top-level `index.html` in a browser with WebGL 2 support. All runtime dependencies are included. The simulation runs offline. **GitHub source** opens the source repository in a new tab.

If the scene does not appear, check that hardware acceleration is enabled. If your browser blocks local scripts, run `python3 -m http.server 8080 --bind localhost` in the extracted folder and visit `localhost:8080`. For devices without WebGL 2, open the [2D tutorial](lesson/README.md).

## How the simulation works

| Source | Responsibility |
| --- | --- |
| [flow.js](flow.js) | Computes part positions, vehicle routes, robot handoffs, machining and inspection results on a shared timeline. Scrub in either direction to replay events. |
| [hall.js](hall.js), [equipment.js](equipment.js), [kit.js](kit.js) | Build the factory, storage areas and equipment from geometric primitives. |
| [scene.js](scene.js), [app.js](app.js) | Animate the simulated state and handle orders, camera controls, part tracking and the event log. |

The AGVs take turns using a shared route with branches. During a changeover, a robot sets the next blank aside, removes the finished part and loads the blank. Some vehicles travel empty at the beginning and end of a batch. Inventory is tracked by count. Shelves and boxes illustrate the layout.

**Scope** — The community edition uses fictional work orders, simplified geometry, fixed cycle times and inspection outcomes based on part numbers. It does not connect to or control physical equipment. Production scheduling algorithms and safety interlocks are outside its scope. Do not use simulation results to estimate actual throughput or assess machine safety.

## Tests and license

With Node.js 18 or later, run both commands from the repository root. No package installation is required.

```sh
node test.cjs
node lesson/test.cjs
```

The tests cover part handoffs, resource use, vehicle spacing, inventory counts, inspection routing and reproducible playback.

The community edition code uses the [MIT License](LICENSE). The bundled Three.js 0.169.0 includes its [original license](vendor/three.LICENSE). The offline bundle in `vendor/three.min.js` was built from the three npm package’s `build/three.module.js` with esbuild 0.21.5 and `--format=iife --global-name=THREE --minify --legal-comments=inline`. No rebuild is needed to run the demo.

The DEXU logos and WeChat contact code identify the project and its business contact. They are separate from the code covered by the MIT license.
