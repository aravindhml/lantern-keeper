import Phaser from "phaser";

const LANTERN_SPEED = 10;
const LANTERN_MARGIN = 4;
export class GameScene extends Phaser.Scene {
  constructor() {
    super("Game");
  }

  create() {
    this.add.text(4, 4, "Lantern Keeper", { fontSize: "8px", color: "#666" });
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
  }
  update(_time: number, delta: number) {
    // const pointer = this.input.activePointer;
    const t = 1 - Math.exp((-LANTERN_SPEED * delta) / 1000);
    this.lantern.x += (this.target.x - this.lantern.x) * t;
    this.lantern.y += (this.target.y - this.lantern.y) * t;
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

  private lantern!: Phaser.GameObjects.Container;
  private target!: Phaser.Math.Vector2;
}
