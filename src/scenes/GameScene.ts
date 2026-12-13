import Phaser from "phaser";

const LANTERN_SPEED = 10;
const LANTERN_MARGIN = 4;
const COLLECT_DISTANCE = 10;
export class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  create() {
    // this.add.text(4, 4, "Lantern Keeper", { fontSize: "8px", color: "#666" });
    this.scoreText = this.add.text(4, 4, "Score: 0", {
      fontSize: "8px",
      color: "#ffcc66",
    });
    this.scoreText.setDepth(10);
    const circle1 = this.add.circle(0, 0, 24, 0xffaa33, 0.15);
    const circle2 = this.add.circle(0, 0, 12, 0xffaa33, 0.35);
    const circle3 = this.add.circle(0, 0, 4, 0xfff2b0, 1);

    const container = this.add.container(
      this.scale.width / 2,
      this.scale.height / 2,
      [circle1, circle2, circle3],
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

    const g = this.add.graphics();
    g.fillStyle(0xd8ff7a, 0.3);
    g.fillCircle(4, 4, 4);
    g.fillStyle(0xf4ffc0, 1);
    g.fillCircle(4, 4, 1.5);
    g.generateTexture("firefly", 8, 8);
    g.destroy();
    this.fireFlies = this.physics.add.group({
      defaultKey: "firefly",
      maxSize: 8,
    });
    this.time.addEvent({
      delay: 1500,
      loop: true,
      callback: () => this.spawnFireFly(),
    });
  }
  update(_time: number, delta: number) {
    // const pointer = this.input.activePointer;
    const t = 1 - Math.exp((-LANTERN_SPEED * delta) / 1000);
    this.lantern.x += (this.target.x - this.lantern.x) * t;
    this.lantern.y += (this.target.y - this.lantern.y) * t;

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
  }
  private collectFireFly(f: Phaser.Physics.Arcade.Sprite) {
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
    const x = Phaser.Math.Between(10, this.scale.width - 10);
    const y = Phaser.Math.Between(10, this.scale.height - 10);
    f.enableBody(true, x, y, true, true);
    f.setVelocity(
      Phaser.Math.FloatBetween(-15, 15),
      Phaser.Math.FloatBetween(-15, 15),
    );
    f.setCollideWorldBounds(true);
    f.setBounce(1);
  }

  private lantern!: Phaser.GameObjects.Container;
  private target!: Phaser.Math.Vector2;
  private fireFlies!: Phaser.Physics.Arcade.Group;
  private score = 0;
  private scoreText!: Phaser.GameObjects.Text;
}
