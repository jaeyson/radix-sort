import { Circle, Line, Node, NodeProps } from '@motion-canvas/2d';
import { MyTxt } from '../utilities_text';
import { createRef, easeInBounce, easeInQuad, Reference, Vector2 } from '@motion-canvas/core';
import { Solarized } from '../utilities';
import { moveTo, nextTo } from '../utilities_moving';

export interface SorterProps extends NodeProps {
	n?: number
}

export class Sorter extends Node {
    n: number;
	bins: Reference<Node>;
	funnel: Reference<Node>;
	wheel: Reference<Circle>;
	
	private binPos(i: number) {
		return new Vector2((i - this.n / 2 + .5) * 100, 0);
	}

	public constructor(props?: SorterProps) {
		super({ ...props });
		this.n = props.n ?? 10;
		this.bins = createRef<Node>();
		this.funnel = createRef<Node>();
		this.wheel = createRef<Circle>();
		this.add(<>
				 <Node ref={this.bins} y={200}/>
				<Line points={[[-50, 100], [-50, 0], [-100, -50], [100, -50], [50, -0], [50, 100]]} stroke={Solarized.gray} lineWidth={3} y={-300} ref={this.funnel}/>
				<Circle ref={this.wheel} fill={Solarized.base01} size={100}/>
				 </>);
		nextTo(this.wheel(), this.funnel(), 'down');
		for (let i = 0; i <= this.n; i++) {
			const pos = this.binPos(i - .5).x;
			this.bins().add(<Line points={[[pos, -50], [pos, 50]]} stroke={Solarized.gray} lineWidth={3}/>);
		}
		this.bins().add(<Line points={[[this.binPos(-.5).x, -50], [this.binPos(-.5).x, -100], [-50, -400]]} stroke={Solarized.gray} lineWidth={3}/>);
		this.bins().add(<Line points={[[this.binPos(this.n-.5).x, -50], [this.binPos(this.n-.5).x, -100], [50, -400]]} stroke={Solarized.gray} lineWidth={3}/>);
	}

	*consume(obj: Node, bin: number) {
		const abs = this.bins().localToWorld().transformPoint(this.binPos(bin).addY(-50));
		yield moveTo(obj, this.wheel());
		yield* obj.absolutePosition(abs, .5, easeInQuad);
	}
}
