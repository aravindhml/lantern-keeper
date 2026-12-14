import Phaser from "phaser";

const LANTERN_SPEED = 10;
const LANTERN_MARGIN = 12;
const COLLECT_DISTANCE = 30;
const LIGHT_MAX = 100;
const LIGHT_DRAIN = 8;
const LIGHT_PER_FIREFLY = 15;
const SHADOW_SPEED = 60;
const SHADOW_SPAWN_DELAY = 2500;
const SHADOW_HIT_DISTANCE = 24;
const LIGHT_SAFE = 30;
const SHADOW_LIGHT_COST = 20;
const SHADOW_SPEED_GROWTH = 1.2; // +1.2 px/s of speed for every second survived
const SHADOW_SPEED_MAX = 150; // never faster than this
const SHADOW_DELAY_SHRINK = 20; // spawn 20 ms sooner for every second survived
const SHADOW_DELAY_MIN = 700;

// The same condition as the "Please rotate" message in index.html: a touch screen held upright.
// matches stays up to date by itself whenever the phone is turned.
const UPRIGHT_PHONE = window.matchMedia(
  "(orientation: portrait) and (pointer: coarse)",
);

export class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  create() {
    // this.add.text(4, 4, "Lantern Keeper", { fontSize: "8px", color: "#666" });
    this.isGameOver = false;
    this.isPaused = false;
    this.time.paused = false;
    this.elapsed = 0;
    this.light = LIGHT_MAX;
    this.score = 0;
    this.scoreText = this.add.text(12, 12, "Score: 0", {
      fontSize: "24px",
      color: "#ffcc66",
    });
    this.scoreText.setDepth(10);
    const circle1 = this.add.circle(0, 0, 72, 0xffaa33, 0.15);
    const circle2 = this.add.circle(0, 0, 36, 0xffaa33, 0.35);
    const circle3 = this.add.circle(0, 0, 12, 0xfff2b0, 1);
    this.outerGlow = circle1;
    this.innerGlow = circle2;

    const container = this.add.container(
      this.scale.width / 2,
      this.scale.height / 2,
      [this.outerGlow, this.innerGlow, circle3],
    );
    this.lantern = container;
    this.target = new Phaser.Math.Vector2(
      this.scale.width / 2,
      this.scale.height / 2,
    );
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      this.setTarget(pointer.x, pointer.y);
    });
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.setTarget(pointer.x, pointer.y);
    });

    if (!this.textures.exists("firefly")) {
      const g = this.add.graphics();
      g.fillStyle(0xd8ff7a, 0.3);
      g.fillCircle(12, 12, 12);
      g.fillStyle(0xf4ffc0, 1);
      g.fillCircle(12, 12, 4.5);
      g.generateTexture("firefly", 24, 24);
      g.destroy();
    }
    this.fireFlies = this.physics.add.group({
      defaultKey: "firefly",
      maxSize: 8,
    });
    this.time.addEvent({
      delay: 1500,
      loop: true,
      callback: () => this.spawnFireFly(),
    });

    if (!this.textures.exists("shadow")) {
      const g = this.add.graphics();
      g.fillStyle(0x3b2a55, 0.6); // faint violet edge
      g.fillCircle(18, 18, 18);
      g.fillStyle(0x140c20, 1); // near-black core
      g.fillCircle(18, 18, 12);
      g.generateTexture("shadow", 36, 36);
      g.destroy();
    }
    this.shadows = this.physics.add.group({
      defaultKey: "shadow",
      maxSize: 20,
    });

    this.scheduleShadow();

    // With Scale.EXPAND the game area changes size when the screen does (e.g. rotating the phone).
    // Move the walls fireflies bounce off to the new edges.
    const onResize = (size: Phaser.Structs.Size) => {
      this.physics.world.setBounds(0, 0, size.width, size.height);
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    // The scale manager belongs to the whole game, not this scene, so the listener would outlive
    // the run. Remove it when the scene shuts down (game over), or the old one would still fire.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
    });
  }

  update(_time: number, delta: number) {
    // const pointer = this.input.activePointer;
    if (this.isGameOver) {
      return;
    }
    if (this.pauseIfUpright()) {
      return;
    }
    this.elapsed += delta / 1000;
    const t = 1 - Math.exp((-LANTERN_SPEED * delta) / 1000);
    this.lantern.x += (this.target.x - this.lantern.x) * t;
    this.lantern.y += (this.target.y - this.lantern.y) * t;

    //shrinking light logic
    this.light = Math.max(0, this.light - (LIGHT_DRAIN * delta) / 1000);
    const ratio = this.light / LIGHT_MAX;
    const scale = 0.2 + 0.8 * ratio;

    this.outerGlow.setScale(scale);
    this.innerGlow.setScale(scale);

    if (this.light <= 0) {
      this.endRun();
      return;
    }

    //temp debug
    this.scoreText.setText(
      `Score: ${this.score}  Light: ${Math.ceil(this.light)}`,
    );

    for (const child of this.fireFlies.getChildren()) {
      const f = child as Phaser.Physics.Arcade.Sprite;
      if (f == null || !f.active) {
        continue;
      }

      if (
        Phaser.Math.Distance.Between(this.lantern.x, this.lantern.y, f.x, f.y) <
        COLLECT_DISTANCE
      ) {
        this.collectFireFly(f);
        this.score += 1;
        this.scoreText.setText(`Score: ${this.score}`);
      }
    }
    const speed = Math.min(
      SHADOW_SPEED_MAX,
      SHADOW_SPEED + SHADOW_SPEED_GROWTH * this.elapsed,
    );
    for (const child of this.shadows.getChildren()) {
      const s = child as Phaser.Physics.Arcade.Sprite;
      if (s == null || !s.active) {
        continue;
      }

      this.physics.moveToObject(s, this.lantern, speed);
      if (
        Phaser.Math.Distance.Between(this.lantern.x, this.lantern.y, s.x, s.y) <
        SHADOW_HIT_DISTANCE
      ) {
        this.hitByShadow(s);
      }

      if (this.isGameOver) {
        return;
      }
    }
  }
  private collectFireFly(f: Phaser.Physics.Arcade.Sprite) {
    this.light = Math.min(LIGHT_MAX, this.light + LIGHT_PER_FIREFLY);
    f.disableBody(true, true);
  }
  private setTarget(x: number, y: number) {
    this.target.x = Phaser.Math.Clamp(
      x,
      LANTERN_MARGIN,
      this.scale.width - LANTERN_MARGIN,
    );
    this.target.y = Phaser.Math.Clamp(
      y,
      LANTERN_MARGIN,
      this.scale.height - LANTERN_MARGIN,
    );
  }
  private spawnFireFly() {
    const f = this.fireFlies.get() as Phaser.Physics.Arcade.Sprite | null;
    if (f === null) {
      return;
    }
    const x = Phaser.Math.Between(30, this.scale.width - 30);
    const y = Phaser.Math.Between(30, this.scale.height - 30);
    f.enableBody(true, x, y, true, true);
    f.setVelocity(
      Phaser.Math.FloatBetween(-45, 45),
      Phaser.Math.FloatBetween(-45, 45),
    );
    f.setCollideWorldBounds(true);
    f.setBounce(1);
  }

  private spawnShadow() {
    const s = this.shadows.get() as Phaser.Physics.Arcade.Sprite | null;
    if (s == null) {
      return;
    }
    const side = Phaser.Math.Between(0, 3);
    let x = 0;
    let y = 0;

    switch (side) {
      //top
      case 0:
        x = Phaser.Math.Between(0, this.scale.width);
        y = -24;
        break;
      //right
      case 1:
        x = 24 + this.scale.width;
        y = Phaser.Math.Between(0, this.scale.height);
        break;
      //bottom
      case 2:
        y = 24 + this.scale.height;
        x = Phaser.Math.Between(0, this.scale.width);
        break;
      //left
      case 3:
        y = Phaser.Math.Between(0, this.scale.height);
        x = -24;
        break;
    }
    s.enableBody(true, x, y, true, true);
  }

  private hitByShadow(s: Phaser.Physics.Arcade.Sprite) {
    if (this.light < LIGHT_SAFE) {
      this.endRun();
      return;
    }
    this.light = Math.max(0, this.light - SHADOW_LIGHT_COST);
    s.disableBody(true, true);
  }

  private scheduleShadow() {
    const delay = Math.max(
      SHADOW_DELAY_MIN,
      SHADOW_SPAWN_DELAY - SHADOW_DELAY_SHRINK * this.elapsed,
    );
    this.time.delayedCall(delay, () => {
      this.spawnShadow();
      this.scheduleShadow(); // book the next one, with an updated delay
    });
  }
  // Freezes the run while the phone is held upright (index.html shows the rotate message then).
  // Returns true while paused, so update() can skip the rest of the frame.
  private pauseIfUpright(): boolean {
    const upright = UPRIGHT_PHONE.matches;
    if (upright !== this.isPaused) {
      this.isPaused = upright;
      this.time.paused = upright; // freezes the firefly and shadow spawn timers
      if (upright) {
        this.physics.pause(); // freezes drifting fireflies and creeping shadows
      } else {
        this.physics.resume();
      }
    }
    return upright;
  }

  private endRun() {
    this.isGameOver = true;
    this.physics.pause();
    this.time.removeAllEvents();
    this.scene.start("GameOver", { score: this.score });
  }

  private lantern!: Phaser.GameObjects.Container;
  private target!: Phaser.Math.Vector2;
  private fireFlies!: Phaser.Physics.Arcade.Group;
  private score = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private light = LIGHT_MAX;
  private outerGlow!: Phaser.GameObjects.Arc;
  private innerGlow!: Phaser.GameObjects.Arc;
  private isGameOver = false;
  private shadows!: Phaser.Physics.Arcade.Group;
  private elapsed = 0;
  private isPaused = false;
}
