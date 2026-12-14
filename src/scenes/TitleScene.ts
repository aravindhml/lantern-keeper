import Phaser from "phaser";
export class TitleScene extends Phaser.Scene {
  constructor() {
    super("Title");
  }

  create() {
    this.add
      .text(
        this.scale.width / 2,
        this.scale.height / 2 - 36,
        "Lantern Keeper",
        { fontSize: "48px", color: "#ffcc66" },
      )
      .setOrigin(0.5);
    this.add
      .text(this.scale.width / 2, this.scale.height / 2 + 36, "Tap to start", {
        fontSize: "24px",
        color: "#666",
      })
      .setOrigin(0.5);

    this.input.once("pointerdown", () => this.scene.start("Game"));
  }
}
