import {
  LitElement,
  html,
  TemplateResult,
  CSSResult,
  css,
  PropertyValues,
} from 'lit';
import { property, state } from 'lit/decorators.js';
import {
  ActionConfig,
  HomeAssistant,
  LovelaceCardConfig,
} from 'custom-card-helpers';
import { HassEntity } from 'home-assistant-js-websocket';

export interface PowerCardConfig extends LovelaceCardConfig {
  type: string;
  name?: string;

  //Line settings
  hide_inactive_entities?: boolean;
  speed_factor?: number;

  // Icons
  grid_icon?: string;
  battery_icon?: string;
  pv0_icon?: string;
  pv1_icon?: string;
  pv2_icon?: string;
  pv3_icon?: string;
  inverter0_icon?: string;
  inverter1_icon?: string;
  building0_icon?: string;
  building1_icon?: string;
  building2_icon?: string;
  building3_icon?: string;
  appliance0_icon?: string;
  appliance1_icon?: string;
  appliance2_icon?: string;
  appliance3_icon?: string;
  appliance4_icon?: string;
  ev0_icon?: string;
  ev1_icon?: string;
  ev2_icon?: string;

  // What click through to. The "leaf" node ev and appliances implicitly click through to their
  // entity from their parent to themselves
  grid_entity?: string;
  battery_entity?: string;
  pv0_entity?: string;
  pv1_entity?: string;
  pv2_entity?: string;
  pv3_entity?: string;
  inverter0_entity?: string;
  inverter1_entity?: string;
  building0_entity?: string;
  building1_entity?: string;
  building2_entity?: string;
  building3_entity?: string;

  // Power from one thing to another
  pv0_to_battery_entity?: string;
  pv0_to_inverter0_entity?: string;
  pv1_to_inverter1_entity?: string;
  pv2_to_inverter1_entity?: string;
  pv3_to_inverter0_entity?: string;
  pv3_to_battery_entity?: string;
  battery_to_inverter0_entity?: string;
  inverter0_to_battery_entity?: string;
  inverter1_to_inverter0_entity?: string;
  inverter0_to_building1_entity?: string;
  inverter0_to_grid_entity?: string;
  grid_to_inverter0_entity?: string;
  grid_to_building1_entity?: string;
  inverter1_to_grid_entity?: string;
  inverter1_to_building1_entity?: string;
  building1_to_ev1_entity?: string;
  building1_to_building0_entity?: string;
  building1_to_building2_entity?: string;
  building1_to_building3_entity?: string;
  building1_to_appliance2_entity?: string;
  building1_to_appliance0_entity?: string;
  building0_to_ev0_entity?: string;
  building0_to_ev2_entity?: string;
  building0_to_appliance1_entity?: string;
  building2_to_appliance4_entity?: string;
  building3_to_appliance3_entity?: string;

  // Extra entities that are shown on the card
  grid_extra_entity?: string;
  pv0_extra_entity?: string;
  pv1_extra_entity?: string;
  pv2_extra_entity?: string;
  pv3_extra_entity?: string;
  inverter0_extra_entity?: string;
  inverter1_extra_entity?: string;
  building0_extra_entity?: string;
  building1_extra_entity?: string;
  building2_extra_entity?: string;
  building3_extra_entity?: string;
  battery_extra_entity?: string;
  appliance0_extra_entity?: string;
  appliance1_extra_entity?: string;
  appliance2_extra_entity?: string;
  appliance3_extra_entity?: string;
  appliance4_extra_entity?: string;
  ev0_extra_entity?: string;
  ev1_extra_entity?: string;
  ev2_extra_entity?: string;

  tap_action?: ActionConfig;
  hold_action?: ActionConfig;
  double_tap_action?: ActionConfig;
}

export class BubbleData {
  public mainValue: number = 0;
  public mainUnitOfMeasurement: string | undefined;
  public clickEntitySlot: string | null = null;
  public clickEntityHassState: HassEntity | null = null;
  public icon: string | undefined;
  public extraValue: string | undefined;
  public extraUnitOfMeasurement: string | undefined;
  public noEntitiesWithValueFound = true;
  public color: string | undefined;
  public disabled = false;
}

export class SensorElement {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public value: any;
  public speed = 0;
  public currentDelta = 0;
  public maxPosition = 30;
  public unitOfMeasurement = '';
  public entity = '';
  public circle?: SVGPathElement;
  public line?: SVGPathElement;
  public lineLength: number | null = null;
  public sourceColor: string = '';
  public destColor: string = '';
  public sourceR: number = 0;
  public sourceG: number = 0;
  public sourceB: number = 0;
  public destR: number = 0;
  public destG: number = 0;
  public destB: number = 0;
  public nonZeroInARow = 0;
  public prevTimestamp = 0;
  public entitySlot: string;
  private static readonly defaultSpeedFactor = 0.04;

  constructor(entity: string, enitySlot: string) {
    this.entity = entity;
    this.entitySlot = enitySlot;
    this.value = 0;
  }

  public setValueAndUnitOfMeasurement(
    entityState: string | undefined,
    unitOfMeasurement: string | undefined,
  ): void {
    if (entityState === undefined) {
      this.value = 0;
      return;
    }

    if (unitOfMeasurement === undefined) {
      this.value = entityState;
      return;
    }

    const valueFromState = parseFloat(entityState);

    switch (unitOfMeasurement) {
      case 'W':
      case 'w':
      case 'kW':
        this.value = valueFromState;
        if (unitOfMeasurement === 'kW') {
          this.value *= 1000;
        }
        this.unitOfMeasurement = 'W';
        this.value = Math.round(this.value);
        break;
      case '%':
        this.value = valueFromState;
        this.unitOfMeasurement = unitOfMeasurement;
        break;
      default:
        this.value = entityState;
        this.unitOfMeasurement = unitOfMeasurement;
    }
  }

  public spuriousValue(): boolean {
    return this.nonZeroInARow > 3;
  }

  public setSpeed(factor: number | undefined): void {
    this.speed = 0;

    let speedFactor: number;

    if (factor === undefined || factor > 1 || factor <= 0) {
      speedFactor = SensorElement.defaultSpeedFactor;
    } else {
      speedFactor = factor;
    }

    this.speed = (speedFactor * this.value) / 1000;

    if (this.speed > 0) {
      this.nonZeroInARow++;
    } else {
      this.nonZeroInARow = 0;
    }
  }

  public setColors(sourceColor: string, destColor: string): void {
    this.sourceColor = sourceColor;
    this.destColor = destColor;

    let startColor = sourceColor;
    let endColor = destColor;

    if (sourceColor.startsWith('var(')) {
      startColor = getComputedStyle(document.documentElement)
        .getPropertyValue(sourceColor.substring(4, sourceColor.length - 1))
        .trim();
    }

    if (destColor.startsWith('var(')) {
      endColor = getComputedStyle(document.documentElement)
        .getPropertyValue(destColor.substring(4, destColor.length - 1))
        .trim();
    }

    this.sourceR = parseInt(startColor.slice(1, 3), 16);
    this.sourceG = parseInt(startColor.slice(3, 5), 16);
    this.sourceB = parseInt(startColor.slice(5, 7), 16);
    this.destR = parseInt(endColor.slice(1, 3), 16);
    this.destG = parseInt(endColor.slice(3, 5), 16);
    this.destB = parseInt(endColor.slice(5, 7), 16);
  }
}

export class PowerCard extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;
  @property() private config!: PowerCardConfig;
  @state() private cardWidth = 0;
  @property({ attribute: false }) public cardElements: Map<
    string,
    SensorElement
  > = new Map();

  private disabledEntities: Set<string> = new Set();

  readonly colorMapping: { [key: string]: string } = {
    inverter: '#ff702b',
    pv: 'var(--warning-color)',
    grid: 'var(--primary-text-color)',
    battery: 'var(--success-color)',
    building: 'var(--info-color)',
    appliance: 'var(--error-color)',
    ev: '#a649c8',
  };

  private mapEntityToColors(entity: string): [string, string] {
    let source = '';
    let target = '';

    if (entity.includes('_to_')) {
      const parts = entity.split('_to_');
      source = parts[0];
      target = parts[1].split('_')[0];
    } else {
      const parts = entity.split('_');
      source = parts[0];
      target = source;
    }

    // Remove numbers from names as they aren't used for coloring
    const processStrings = (str: string, prefix: string) => ({
      str: str.startsWith(prefix) ? prefix : str,
    });

    ['appliance', 'ev', 'building', 'inverter', 'pv'].forEach(nodeName => {
      target = processStrings(target, nodeName).str;
      source = processStrings(source, nodeName).str;
    });

    return [this.colorMapping[source], this.colorMapping[target]];
  }

  public setConfig(config: LovelaceCardConfig): void {
    if (!config) {
      throw new Error('common.invalid_configuration');
    }

    this.config = {
      ...config,
    };

    if (this.config.grid_icon == null)
      this.config.grid_icon = 'mdi:transmission-tower';

    if (this.config.pv0_icon == null)
      this.config.pv0_icon = 'mdi:solar-power-variant';
    if (this.config.pv1_icon == null)
      this.config.pv1_icon = 'mdi:solar-power-variant';
    if (this.config.pv2_icon == null)
      this.config.pv2_icon = 'mdi:solar-power-variant';
    if (this.config.pv3_icon == null)
      this.config.pv3_icon = 'mdi:solar-power-variant';

    if (this.config.inverter0_icon == null)
      this.config.inverter0_icon = 'mdi:meter-electric';
    if (this.config.inverter1_icon == null)
      this.config.inverter1_icon = 'mdi:meter-electric';

    if (this.config.building0_icon == null)
      this.config.building0_icon = 'mdi:home';
    if (this.config.building1_icon == null)
      this.config.building1_icon = 'mdi:home';
    if (this.config.building2_icon == null)
      this.config.building2_icon = 'mdi:home';
    if (this.config.building3_icon == null)
      this.config.building3_icon = 'mdi:home';

    if (this.config.battery_icon == null)
      this.config.battery_icon = 'mdi:battery-medium';

    if (this.config.appliance0_icon == null)
      this.config.appliance0_icon = 'mdi:air-filter';
    if (this.config.appliance1_icon == null)
      this.config.appliance1_icon = 'mdi:air-filter';
    if (this.config.appliance2_icon == null)
      this.config.appliance2_icon = 'mdi:air-filter';
    if (this.config.appliance3_icon == null)
      this.config.appliance3_icon = 'mdi:air-filter';
    if (this.config.appliance4_icon == null)
      this.config.appliance4_icon = 'mdi:air-filter';

    if (this.config.ev0_icon == null) this.config.ev0_icon = 'mdi:car-sports';
    if (this.config.ev1_icon == null) this.config.ev1_icon = 'mdi:car-sports';
    if (this.config.ev2_icon == null) this.config.ev2_icon = 'mdi:car-sports';

    if (this.config.speed_factor == null) this.config.speed_factor = 0.04;

    this.createCardElements();
  }

  private createCardElements(): void {
    Object.keys(this.config).forEach(key => {
      if (this.config[key] != null && key.includes('_entity')) {
        const sensorName = this.config[key].toString();
        this.cardElements.set(key, new SensorElement(sensorName, key));

        const [sourceColor, targetColor] = this.mapEntityToColors(key);
        this.cardElements.get(key)?.setColors(sourceColor, targetColor);
      }
    });
  }

  public getCardSize() {
    return 5;
  }

  public static getStubConfig(): Record<string, unknown> {
    return {};
  }

  public writeBubbleDiv(bubbleData: BubbleData): TemplateResult {
    if (bubbleData.noEntitiesWithValueFound) {
      bubbleData.disabled = true;
      return html``;
    }

    if (bubbleData.disabled) {
      bubbleData.color = 'rgb(100, 100, 100)';
    }

    if (
      bubbleData.extraValue !== undefined &&
      (bubbleData.icon === 'mdi:battery-medium' ||
        bubbleData.icon === 'mdi:battery')
    ) {
      bubbleData.icon = this.getBatteryIcon(
        parseFloat(bubbleData.extraValue),
        bubbleData.mainValue,
        bubbleData.disabled,
      );
    }

    return html`<div
      class="acc_container ${bubbleData.clickEntitySlot}"
      style="color: ${bubbleData.color}"
      @click="${() => this._handleClick(bubbleData.clickEntityHassState)}"
    >
      ${bubbleData.extraValue !== null
        ? html`<div class="acc_text_extra">
            ${bubbleData.extraValue}${bubbleData.extraUnitOfMeasurement}
          </div>`
        : html``}
      <ha-icon class="acc_icon" icon="${bubbleData.icon}"></ha-icon>
      <div class="acc_text">
        ${bubbleData.mainValue}${bubbleData.mainUnitOfMeasurement}
      </div>
    </div>`;
  }

  private getBatteryIcon(
    batteryValue: number,
    batteryChargeDischargeValue: number,
    disabled: boolean,
  ) {
    const emptyValue = 5;

    let tempSocValue = batteryValue;
    if (batteryValue <= emptyValue) {
      tempSocValue = 0;
    }

    const batteryStateRoundedValue = Math.ceil(tempSocValue / 10) * 10;
    let batteryStateIconString = '-' + batteryStateRoundedValue.toString();

    // show charging icon beside battery state
    let batteryCharging: string = '-charging';
    if (batteryChargeDischargeValue <= 0 || disabled) {
      batteryCharging = '';
    }

    if (batteryStateRoundedValue === 100) {
      batteryStateIconString = '';
    }
    if (batteryStateRoundedValue <= emptyValue) {
      batteryStateIconString = '-outline';
    }

    return 'mdi:battery' + batteryCharging + batteryStateIconString;
  }

  public writeCircleAndStraightLine(
    sensorName: string,
    line: {
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      detourX: number;
      detourY: number;
      detour2X?: number;
      detour2Y?: number;
    },
  ) {
    const entity = this.cardElements.get(sensorName);
    if (entity == null) return html``;

    let pathD =
      'M' +
      line.startX +
      ',' +
      line.startY +
      ' L' +
      line.detourX +
      ',' +
      line.detourY;
    if (line.detour2X !== undefined && line.detour2Y !== undefined) {
      pathD += ' L' + line.detour2X + ',' + line.detour2Y;
    }
    pathD += ' L' + line.endX + ',' + line.endY;

    return html`<svg>
      <defs>
        <linearGradient
          id="${sensorName + '_gradient'}"
          gradientUnits="userSpaceOnUse"
          x1="${line.startX}"
          y1="${line.startY}"
          x2="${line.endX}"
          y2="${line.endY}"
        >
          <stop offset="0%" style="stop-color:${entity.sourceColor};" />
          <stop offset="100%" style="stop-color:${entity.destColor};" />
        </linearGradient>
      </defs>
      <path
        d="${pathD}"
        id="${sensorName + '_line'}"
        stroke="url(#${sensorName + '_gradient'})"
        fill="none"
        stroke-width="1"
        visibility="${this.config.hide_inactive_entities
          ? 'hidden'
          : 'visible'}"
      ></path>
      <circle r="4" visibility="hidden" id="${sensorName + '_circle'}"></circle>
    </svg>`;
  }

  public _handleClick(stateObj: HassEntity | null) {
    if (stateObj == null) return;
    const event = new CustomEvent('hass-more-info', {
      bubbles: true,
      cancelable: true,
      composed: true,
      detail: { entityId: stateObj.entity_id },
    });
    if (this.shadowRoot == null) return;
    this.shadowRoot.dispatchEvent(event);
  }

  private animationFrame?: number;

  private readonly resizeObserver = new ResizeObserver(([entry]) => {
    this.cardWidth = entry.contentRect.width;
  });

  private readonly animateCircles = (timestamp: number): void => {
    this.animationFrame = requestAnimationFrame(this.animateCircles);
    this.updateAllCircles(timestamp);
  };

  public connectedCallback(): void {
    super.connectedCallback();
    this.resizeObserver.observe(this);
    if (this.animationFrame === undefined) {
      this.animationFrame = requestAnimationFrame(this.animateCircles);
    }
  }

  public disconnectedCallback(): void {
    this.resizeObserver.disconnect();
    if (this.animationFrame !== undefined) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = undefined;
    }
    super.disconnectedCallback();
  }

  public shouldUpdate(changedProperties: PropertyValues): boolean {
    // A simultaneous HA update must never veto a layout or config change.
    const previous = changedProperties.get('hass');
    return (
      changedProperties.size !== 1 ||
      !previous ||
      this.sensorChangeDetected(previous)
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private sensorChangeDetected(oldValue: any): boolean {
    let change = false;
    this.cardElements.forEach((_, key) => {
      if (
        this.hass.states[this.config[key]] !== undefined &&
        this.hass.states[this.config[key]].state !==
          oldValue.states[this.config[key]].state
      ) {
        change = true;
      }
    });
    return change;
  }

  public async performUpdate(): Promise<void> {
    this.cardElements.forEach(sensor => {
      if (this.hass.states[sensor.entity]) {
        sensor.setValueAndUnitOfMeasurement(
          this.hass.states[sensor.entity].state,
          this.hass.states[sensor.entity].attributes.unit_of_measurement,
        );
        sensor.setSpeed(this.config.speed_factor);
      }
    });

    super.performUpdate();
  }

  protected render(): TemplateResult | void {
    // Use the same geometry for the grid and paths, even on the first render.
    const width = this.cardWidth || this.getBoundingClientRect().width;
    const unit = (width < 200 ? 250 : width) / 120;
    const diameter = 19 * unit + 2; // Include the two 1px borders.
    const r = diameter / 2;
    const gap = 10 * unit;
    const pitch = diameter + gap;
    const columns = 4;
    const cells: [string, TemplateResult][] = [
      ['pv_2', this.writePvIconBubble(2)],
      ['pv_1', this.writePvIconBubble(1)],
      ['pv_0', this.writePvIconBubble(0)],
      ['pv_3', this.writePvIconBubble(3)],
      ['inverter_1', this.writeInverterIconBubble(1)],
      ['inverter_0', this.writeInverterIconBubble(0)],
      ['battery', this.writeBatteryIconBubble()],
      ['ev_0', this.writeNodeIconBubble('ev', 0)],
      ['ev_1', this.writeNodeIconBubble('ev', 1)],
      ['grid', this.writeGridIconBubble()],
      ['building_0', this.writeBuildingIconBubble(0)],
      ['ev_2', this.writeNodeIconBubble('ev', 2)],
      ['appliance_0', this.writeNodeIconBubble('appliance', 0)],
      ['building_1', this.writeBuildingIconBubble(1)],
      ['building_2', this.writeBuildingIconBubble(2)],
      ['appliance_1', this.writeNodeIconBubble('appliance', 1)],
      ['appliance_2', this.writeNodeIconBubble('appliance', 2)],
      ['building_3', this.writeBuildingIconBubble(3)],
      ['appliance_3', this.writeNodeIconBubble('appliance', 3)],
      ['appliance_4', this.writeNodeIconBubble('appliance', 4)],
    ];
    const svgViewWidth = columns * pitch - gap;
    const svgViewHeight = Math.ceil(cells.length / columns) * pitch - gap;
    const centerCoordinates: Record<string, { x: number; y: number }> = {};
    cells.forEach(([area], index) => {
      centerCoordinates[area.replace('_', '')] = {
        x: r + (index % columns) * pitch,
        y: r + Math.floor(index / columns) * pitch,
      };
    });

    const lines: Record<
      string,
      {
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        detourX: number;
        detourY: number;
        detour2X?: number;
        detour2Y?: number;
      }
    > = {};

    // Generate all of the line start and end points
    Object.keys(this.config).forEach(key => {
      if (this.config[key] != null && key.includes('_to_')) {
        const parts = key.split('_to_');
        const source = parts[0];
        const target = parts[1].split('_')[0];

        if (!centerCoordinates[source] || !centerCoordinates[target]) return;

        //If the key is pv3_to_inverter0, route around battery via right side
        if (key.includes('pv3_to_inverter0')) {
          const detour1X =
            (centerCoordinates['battery'].x + centerCoordinates['ev0'].x) / 2;

          const detour2X =
            (centerCoordinates['battery'].x +
              centerCoordinates['building0'].x) /
            2;
          const detour2Y =
            (centerCoordinates['battery'].y +
              centerCoordinates['building0'].y) /
            2;

          // Equal angles at detour2: match incoming angle to outgoing angle
          const dxOut = Math.abs(centerCoordinates[target].x - detour2X);
          const dyOut = Math.abs(centerCoordinates[target].y - detour2Y);
          const dxIn = Math.abs(detour2X - detour1X);
          const dyIn = dxOut > 0 ? (dxIn * dyOut) / dxOut : dxIn;
          const detour1Y = detour2Y - dyIn;

          let angle = Math.atan2(
            detour1Y - centerCoordinates[source].y,
            detour1X - centerCoordinates[source].x,
          );

          const startX = centerCoordinates[source].x + r * Math.cos(angle);
          const startY = centerCoordinates[source].y + r * Math.sin(angle);

          angle = Math.atan2(
            centerCoordinates[target].y - detour2Y,
            centerCoordinates[target].x - detour2X,
          );

          const endX = centerCoordinates[target].x - r * Math.cos(angle);
          const endY = centerCoordinates[target].y - r * Math.sin(angle);

          lines[key] = {
            startX,
            startY,
            endX,
            endY,
            detourX: detour1X,
            detourY: detour1Y,
            detour2X,
            detour2Y,
          };
          //If the key is inverter0_to_building1, then we need to add a detour to the line
        } else if (key.includes('inverter0_to_building1')) {
          const detourX =
            centerCoordinates['building0'].x -
            (centerCoordinates['building0'].x - centerCoordinates['grid'].x) /
              2;

          const detourY = centerCoordinates['grid'].y;

          let angle = Math.atan2(
            detourY - centerCoordinates[source].y,
            detourX - centerCoordinates[source].x,
          );

          const startX = centerCoordinates[source].x + r * Math.cos(angle);
          const startY = centerCoordinates[source].y + r * Math.sin(angle);

          angle = Math.atan2(
            centerCoordinates[target].y - detourY,
            centerCoordinates[target].x - detourX,
          );

          const endX = centerCoordinates[target].x - r * Math.cos(angle);
          const endY = centerCoordinates[target].y - r * Math.sin(angle);

          lines[key] = {
            startX,
            startY,
            endX,
            endY,
            detourX,
            detourY,
          };
        } else {
          const angle = Math.atan2(
            centerCoordinates[target].y - centerCoordinates[source].y,
            centerCoordinates[target].x - centerCoordinates[source].x,
          );

          lines[key] = {
            startX: centerCoordinates[source].x + r * Math.cos(angle),
            startY: centerCoordinates[source].y + r * Math.sin(angle),
            endX: centerCoordinates[target].x - r * Math.cos(angle),
            endY: centerCoordinates[target].y - r * Math.sin(angle),
            detourX: centerCoordinates[target].x - r * Math.cos(angle),
            detourY: centerCoordinates[target].y - r * Math.sin(angle),
          };
        }
      }
    });

    return html`
      <ha-card .header=${this.config.name} tabindex="0">
        <div id="power-card">
          <div
            class="grid_container"
            style="grid-template-columns: repeat(${columns}, ${diameter}px);
                   grid-auto-rows: ${diameter}px; gap: ${gap}px;
                   --unit: ${unit}px;"
          >
            <svg
              class="power_lines"
              viewBox="0 0 ${svgViewWidth} ${svgViewHeight}"
              preserveAspectRatio="none"
            >
              ${Object.entries(lines).map(([key, line]) =>
                this.writeCircleAndStraightLine(key, line),
              )}
            </svg>
            ${cells.map(
              ([area, bubble]) => html`<div class="${area}">${bubble}</div>`,
            )}
          </div>
        </div>
      </ha-card>
    `;
  }

  private writePvIconBubble(pvNumber: number): TemplateResult {
    let pvEntities = [];

    if (pvNumber === 0) {
      pvEntities = [
        'pv' + pvNumber + '_to_inverter' + pvNumber + '_entity',
        'pv' + pvNumber + '_to_battery_entity',
      ];
    } else if (pvNumber === 2) {
      pvEntities = ['pv2_to_inverter1_entity'];
    } else if (pvNumber === 3) {
      pvEntities = ['pv3_to_inverter0_entity', 'pv3_to_battery_entity'];
    } else {
      pvEntities = ['pv' + pvNumber + '_to_inverter' + pvNumber + '_entity'];
    }

    const bubbleData: BubbleData = this.calculateIconBubbleData(
      pvEntities,
      this.colorMapping['pv'],
      'pv' + pvNumber + '_entity',
      'pv' + pvNumber + '_extra_entity',
    );

    bubbleData.icon = this.config['pv' + pvNumber + '_icon'];

    if (
      bubbleData.mainUnitOfMeasurement === 'W' &&
      Math.abs(bubbleData.mainValue) < 10
    ) {
      bubbleData.disabled = true;
    }

    if (bubbleData.disabled) {
      this.disabledEntities.add('pv' + pvNumber);
    } else {
      this.disabledEntities.delete('pv' + pvNumber);
    }

    return this.writeBubbleDiv(bubbleData);
  }

  private writeInverterIconBubble(inverterNumber: number): TemplateResult {
    let inverterEntities = [];

    if (inverterNumber === 0) {
      inverterEntities = [
        'inverter' + inverterNumber + '_to_grid_entity',
        'inverter' + inverterNumber + '_to_building1_entity',
        '-inverter1_to_inverter' + inverterNumber + '_entity',
        '-grid_to_inverter' + inverterNumber + '_entity',
      ];
    } else {
      inverterEntities = [
        'inverter' + inverterNumber + '_to_grid_entity',
        'inverter' + inverterNumber + '_to_building1_entity',
        'inverter' + inverterNumber + '_to_inverter0_entity',
      ];
    }

    const bubbleData: BubbleData = this.calculateIconBubbleData(
      inverterEntities,
      this.colorMapping['inverter'],
      'inverter' + inverterNumber + '_entity',
      'inverter' + inverterNumber + '_extra_entity',
    );

    bubbleData.icon = this.config['inverter' + inverterNumber + '_icon'];

    if (
      bubbleData.mainUnitOfMeasurement === 'W' &&
      Math.abs(bubbleData.mainValue) < 25
    ) {
      bubbleData.disabled = true;
    }

    if (bubbleData.disabled) {
      this.disabledEntities.add('inverter' + inverterNumber);
    } else {
      this.disabledEntities.delete('inverter' + inverterNumber);
    }

    return this.writeBubbleDiv(bubbleData);
  }

  private writeGridIconBubble(): TemplateResult {
    const gridEntities = [
      '-inverter0_to_grid_entity',
      '-inverter1_to_grid_entity',
      'grid_to_building1_entity',
      'grid_to_inverter0_entity',
    ];

    const bubbleData: BubbleData = this.calculateIconBubbleData(
      gridEntities,
      this.colorMapping['grid'],
      'grid_entity',
      'grid_extra_entity',
    );

    bubbleData.icon = this.config.grid_icon;

    if (
      bubbleData.mainUnitOfMeasurement === 'W' &&
      Math.abs(bubbleData.mainValue) < 100
    ) {
      bubbleData.disabled = true;
    }

    if (bubbleData.disabled) {
      this.disabledEntities.add('grid');
    } else {
      this.disabledEntities.delete('grid');
    }

    return this.writeBubbleDiv(bubbleData);
  }

  private writeBuildingIconBubble(buildingNumber: number): TemplateResult {
    let buildingEntities = [];

    if (buildingNumber === 1) {
      buildingEntities = [
        'inverter0_to_building' + buildingNumber + '_entity',
        'inverter1_to_building' + buildingNumber + '_entity',
        'grid_to_building' + buildingNumber + '_entity',
      ];
    } else {
      buildingEntities = ['building1_to_building' + buildingNumber + '_entity'];
    }

    const bubbleData: BubbleData = this.calculateIconBubbleData(
      buildingEntities,
      this.colorMapping['building'],
      'building' + buildingNumber + '_entity',
      'building' + buildingNumber + '_extra_entity',
    );

    bubbleData.icon = this.config['building' + buildingNumber + '_icon'];

    if (bubbleData.disabled) {
      this.disabledEntities.add('building' + buildingNumber);
    } else {
      this.disabledEntities.delete('building' + buildingNumber);
    }

    return this.writeBubbleDiv(bubbleData);
  }

  private writeBatteryIconBubble(): TemplateResult {
    const batteryEntities = [
      'inverter0_to_battery_entity',
      'pv0_to_battery_entity',
      'pv3_to_battery_entity',
      '-battery_to_inverter0_entity',
    ];
    const bubbleData: BubbleData = this.calculateIconBubbleData(
      batteryEntities,
      this.colorMapping['battery'],
      'battery_entity',
      'battery_extra_entity',
    );

    bubbleData.icon = this.config.battery_icon;

    if (
      bubbleData.mainUnitOfMeasurement === 'W' &&
      Math.abs(bubbleData.mainValue) < 25
    ) {
      bubbleData.disabled = true;
    }

    if (bubbleData.disabled) {
      this.disabledEntities.add('battery');
    } else {
      this.disabledEntities.delete('battery');
    }

    return this.writeBubbleDiv(bubbleData);
  }

  private writeNodeIconBubble(
    nodeName: string,
    nodeNumber: number,
  ): TemplateResult {
    for (let buildingNumber = 0; buildingNumber < 4; buildingNumber++) {
      const entityName =
        'building' +
        buildingNumber +
        '_to_' +
        nodeName +
        nodeNumber +
        '_entity';

      if (entityName in this.config) {
        const nodeEntities = [entityName];

        const bubbleData: BubbleData = this.calculateIconBubbleData(
          nodeEntities,
          this.colorMapping[nodeName],
          entityName,
          nodeName + nodeNumber + '_extra_entity',
        );

        bubbleData.icon = this.config[nodeName + nodeNumber + '_icon'];

        if (
          bubbleData.mainUnitOfMeasurement === 'W' &&
          bubbleData.mainValue <= 10
        ) {
          bubbleData.disabled = true;
        }

        if (bubbleData.disabled) {
          this.disabledEntities.add(nodeName + nodeNumber);
        } else {
          this.disabledEntities.delete(nodeName + nodeNumber);
        }

        return this.writeBubbleDiv(bubbleData);
      }
    }

    return html``;
  }

  private isValueNaN(value: string | number | undefined): boolean {
    if (value === undefined) {
      return true;
    }

    if (typeof value === 'string') {
      return value.trim().toLowerCase() === 'nan';
    }
    return Number.isNaN(value);
  }

  private calculateIconBubbleData(
    entitiesForMainValue: Array<string>,
    bubbleColor: string,
    bubbleClickEntitySlot: string | null = null,
    extraEntitySlot: string | null = null,
  ): BubbleData {
    const bubbleData = new BubbleData();
    bubbleData.clickEntitySlot = bubbleClickEntitySlot;
    bubbleData.color = bubbleColor;

    entitiesForMainValue.forEach((entityHolder: string) => {
      let isSubstractionEntity = false;

      if (entityHolder.substring(0, 1) === '-') {
        entityHolder = entityHolder.substring(1);
        isSubstractionEntity = true;
      }

      const cardElement = this.cardElements.get(entityHolder);

      if (cardElement !== null && cardElement?.value !== undefined) {
        bubbleData.noEntitiesWithValueFound = false;
        bubbleData.mainValue = isSubstractionEntity
          ? bubbleData.mainValue - cardElement?.value
          : bubbleData.mainValue + cardElement?.value;
        bubbleData.mainUnitOfMeasurement = cardElement?.unitOfMeasurement;
      }
    });

    if (extraEntitySlot !== null) {
      const extraEntity = this.cardElements.get(extraEntitySlot);
      bubbleData.extraValue = extraEntity?.value;
      bubbleData.extraUnitOfMeasurement = extraEntity?.unitOfMeasurement;

      if (bubbleData.extraValue == 'unknown') {
        bubbleData.extraValue = '';
        bubbleData.extraUnitOfMeasurement = '';
      } else if (
        bubbleData.extraUnitOfMeasurement == '' &&
        bubbleData.extraValue == '0'
      ) {
        bubbleData.extraValue = extraEntity?.entity;
      } else {
        if (bubbleData.extraUnitOfMeasurement === 'kWh') {
          let numericExtraValue = parseFloat(bubbleData.extraValue || '0');

          //Round to 1 decimal place if less than 10 kWh
          if (Math.abs(numericExtraValue) < 10) {
            numericExtraValue = Math.round(numericExtraValue * 10) / 10;
          } else {
            numericExtraValue = Math.round(numericExtraValue);
          }

          bubbleData.extraValue = numericExtraValue.toString();
        } else if (bubbleData.extraUnitOfMeasurement === 'Wh') {
          let numericExtraValue =
            parseFloat(bubbleData.extraValue || '0') / 1000.0;

          //Round to 1 decimal place if less than 10 kWh
          if (Math.abs(numericExtraValue) < 10) {
            numericExtraValue = Math.round(numericExtraValue * 10) / 10;
          } else {
            numericExtraValue = Math.round(numericExtraValue);
          }

          bubbleData.extraValue = numericExtraValue.toString();
          bubbleData.extraUnitOfMeasurement = 'kWh';
        }
      }

      if (this.isValueNaN(bubbleData.extraValue)) {
        bubbleData.extraValue = '0';
      }
    }

    if (bubbleClickEntitySlot !== null) {
      bubbleData.clickEntityHassState =
        this.hass.states[this.config[bubbleClickEntitySlot]];
    }

    if (Math.abs(bubbleData.mainValue) <= 100) {
      bubbleData.mainUnitOfMeasurement = 'W';
    } else {
      bubbleData.mainUnitOfMeasurement = 'kW';
      // Set mainValue to kW with a single decimal place
      bubbleData.mainValue =
        Math.round((bubbleData.mainValue / 1000) * 10) / 10;
    }

    if (this.isValueNaN(bubbleData.mainValue)) {
      bubbleData.mainValue = 0;
    }

    if (bubbleData.mainValue == 0 && this.config.hide_inactive_entities) {
      bubbleData.disabled = true;
    }

    return bubbleData;
  }

  public updateAllCircles(timestamp: number): void {
    this.cardElements.forEach((_, key) => {
      const element = this.cardElements.get(key);
      if (element !== undefined) this.updateOneCircle(timestamp, element);
    });
  }

  private updateOneCircle(timestamp: number, entity: SensorElement) {
    if (this.shadowRoot == null) return;

    const powerCardElement = <HTMLElement>(
      this.shadowRoot.querySelector('#power-card')
    );

    if (powerCardElement == null) return;

    entity.line = <SVGPathElement>(
      powerCardElement.querySelector('#' + entity.entitySlot + '_line')
    );

    if (entity.line === null) return;

    if (entity.lineLength === null) {
      const lineLength = entity.line.getTotalLength();
      if (isNaN(lineLength)) return;
      entity.lineLength = lineLength;
    }

    entity.circle = <SVGPathElement>(
      powerCardElement.querySelector('#' + entity.entitySlot + '_circle')
    );

    if (entity.circle === null) return;

    let isEntityDisabled = false;

    for (const disabledEntity of this.disabledEntities) {
      if (entity.entitySlot.includes(disabledEntity)) {
        entity.circle.setAttribute('visibility', 'hidden');
        if (this.config.hide_inactive_entities && entity.line) {
          entity.line.setAttribute('visibility', 'hidden');
        }
        isEntityDisabled = true;
        break;
      }
    }

    if (isEntityDisabled || entity.speed === 0 || !entity.spuriousValue()) {
      entity.circle.setAttribute('visibility', 'hidden');
      if (this.config.hide_inactive_entities) {
        entity.line.setAttribute('visibility', 'hidden');
      }
      return;
    }

    entity.circle.setAttribute('visibility', 'visible');
    entity.line.setAttribute('visibility', 'visible');

    if (entity.prevTimestamp === 0) {
      entity.prevTimestamp = timestamp;
      entity.currentDelta = 0;
    }

    entity.currentDelta +=
      Math.abs(entity.speed) * (timestamp - entity.prevTimestamp);

    let percentageDelta = entity.currentDelta / entity.lineLength;

    if (entity.speed > 0) {
      if (percentageDelta >= 1 || isNaN(percentageDelta)) {
        entity.currentDelta = 0;
        percentageDelta = 0.01;
      }
    } else {
      percentageDelta = 1 - percentageDelta;
      if (percentageDelta <= 0 || isNaN(percentageDelta)) {
        entity.currentDelta = 0;
        percentageDelta = 1;
      }
    }

    const point = entity.line.getPointAtLength(
      entity.lineLength * percentageDelta,
    );

    entity.circle.setAttributeNS(null, 'cx', point.x.toString());
    entity.circle.setAttributeNS(null, 'cy', point.y.toString());

    const interpolatedR = Math.round(
      entity.sourceR + percentageDelta * (entity.destR - entity.sourceR),
    )
      .toString(16)
      .padStart(2, '0');
    const interpolatedG = Math.round(
      entity.sourceG + percentageDelta * (entity.destG - entity.sourceG),
    )
      .toString(16)
      .padStart(2, '0');
    const interpolatedB = Math.round(
      entity.sourceB + percentageDelta * (entity.destB - entity.sourceB),
    )
      .toString(16)
      .padStart(2, '0');

    entity.circle.setAttributeNS(
      null,
      'fill',
      '#' + interpolatedR + interpolatedG + interpolatedB,
    );

    entity.prevTimestamp = timestamp;
  }

  protected updated(changedProperties: PropertyValues): void {
    if (changedProperties.has('cardWidth')) {
      this.cardElements.forEach(sensor => {
        sensor.lineLength = null;
      });
    }
  }

  static get styles(): CSSResult {
    return css`
      :host {
        display: block;
      }
      #power-card {
        margin: auto;
        width: max-content;
        padding: 10px;
      }
      .grid_container {
        display: grid;
        position: relative;
      }
      .power_lines {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .acc_container {
        box-sizing: border-box;
        height: 100%;
        width: 100%;
        border: 1px solid currentColor;
        border-radius: 50%;
        position: relative;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .acc_icon {
        --mdc-icon-size: calc(9 * var(--unit));
        width: var(--mdc-icon-size);
        height: var(--mdc-icon-size);
        display: grid;
        place-items: center;
        line-height: 1;
      }
      .acc_text,
      .acc_text_extra {
        position: absolute;
        font-size: calc(3 * var(--unit));
        line-height: 1.2;
        text-align: center;
        white-space: nowrap;
      }
      .acc_text {
        bottom: var(--unit);
      }
      .acc_text_extra {
        top: var(--unit);
        max-width: calc(10 * var(--unit));
        overflow: hidden;
      }
    `;
  }
}
