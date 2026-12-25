class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve]

  def index
    @items = Item.includes(:supplier).by_sku
    # An empty value, as a form's "all suppliers" option sends, means no filter.
    return if !params.key?(:supplier_id) || params[:supplier_id] == ""

    supplier_id = params[:supplier_id]
    return head :bad_request unless supplier_id.is_a?(String) && supplier_id.match?(/\A\d+\z/)

    @items = @items.where(supplier_id: Integer(supplier_id, 10))
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to @item, notice: "Reserved #{amount} units."
  rescue ArgumentError
    redirect_to @item, alert: "Enter a positive whole number of units."
  rescue Item::OutOfStock
    redirect_to @item, alert: "Not enough stock."
  end

  private

  def set_item
    @item = Item.find(params[:id])
  end
end
